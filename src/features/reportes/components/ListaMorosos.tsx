import { Printer } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { BotonWhatsApp } from '@/components/ui/BotonWhatsApp'
import { Button } from '@/components/ui/Button'
import { Select } from '@/components/ui/Select'
import { SinResultados } from '@/components/ui/SinResultados'
import { Tabla } from '@/components/ui/Tabla'
import type { PrestamoHistorico } from '@/features/prestamos'
import { fechaBiblioteca, formatearFecha } from '@/lib/fechas'
import { mensajeAtraso } from '@/lib/whatsapp'
import { agruparMorosos, salonesConMorosos } from '../calcularReportes'

// "Pérez Soto, Ana" se escribe "Ana Pérez Soto" en un mensaje.
const nombreCorrido = (persona: string) => persona.split(', ').reverse().join(' ')

export function ListaMorosos({ prestamos }: { prestamos: PrestamoHistorico[] }) {
  const [tipo, setTipo] = useState('')
  // Desde los gráficos se llega con el salón ya elegido.
  const [parametros] = useSearchParams()
  const [salon, setSalon] = useState(parametros.get('salon') ?? '')
  const morosos = useMemo(() => agruparMorosos(prestamos), [prestamos])
  const tipos = [...new Set(morosos.map(({ tipoPersona }) => tipoPersona))].sort()
  const salones = salonesConMorosos(morosos)
  const visibles = morosos.filter(
    (moroso) =>
      (!tipo || moroso.tipoPersona === tipo) && (!salon || moroso.salon === salon),
  )
  const materiales = visibles.reduce((suma, moroso) => suma + moroso.prestamos.length, 0)

  if (!morosos.length)
    return (
      <SinResultados titulo="Nadie tiene materiales atrasados">
        Aquí aparece quien no devolvió a tiempo un préstamo con fecha límite.
      </SinResultados>
    )

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end gap-4 print:hidden">
        <div className="min-w-60">
          <Select
            label="Tipo de persona"
            value={tipo}
            onChange={(evento) => setTipo(evento.target.value)}
          >
            <option value="">Todos los tipos</option>
            {tipos.map((nombre) => (
              <option key={nombre}>{nombre}</option>
            ))}
          </Select>
        </div>
        {salones.length > 0 && (
          <div className="min-w-60">
            <Select
              label="Salón"
              value={salon}
              onChange={(evento) => setSalon(evento.target.value)}
            >
              <option value="">Todos los salones</option>
              {salones.map((nombre) => (
                <option key={nombre}>{nombre}</option>
              ))}
            </Select>
          </div>
        )}
        <Button icono={Printer} onClick={() => window.print()}>
          Imprimir lista
        </Button>
      </div>
      <div>
        <h2 className="text-2xl font-bold">
          Materiales atrasados al {formatearFecha(fechaBiblioteca())}
          {tipo && ` · ${tipo}`}
          {salon && ` · ${salon}`}
        </h2>
        <p className="text-tinta-suave">
          {visibles.length} {visibles.length === 1 ? 'persona' : 'personas'} ·{' '}
          {materiales} {materiales === 1 ? 'material' : 'materiales'}
        </p>
      </div>
      <p className="text-tinta-suave print:hidden">
        El botón de WhatsApp aparece en quien tiene un celular registrado. Abre el mensaje
        ya escrito y tú decides si lo envías.
      </p>
      <Tabla
        columnas={['Persona', 'Material', 'Debía devolver', 'Atraso']}
        anchoMinimo="min-w-200"
        accionesFijas
      >
        {visibles.map((moroso) => (
          <tbody key={moroso.personaId} className="break-inside-avoid">
            {moroso.prestamos.map((prestamo, indice) => (
              <tr key={prestamo.id} className="align-top">
                {indice === 0 && (
                  <th
                    scope="rowgroup"
                    rowSpan={moroso.prestamos.length}
                    className="font-normal"
                  >
                    <strong className="block">{moroso.persona}</strong>
                    <span className="text-tinta-suave">
                      DNI {moroso.dni} · {moroso.salon || moroso.tipoPersona}
                    </span>
                    {moroso.celular && (
                      <div className="pt-2 print:hidden">
                        <BotonWhatsApp
                          celular={moroso.celular}
                          destinatario={moroso.persona}
                          mensaje={mensajeAtraso(
                            nombreCorrido(moroso.persona),
                            moroso.prestamos,
                          )}
                        />
                      </div>
                    )}
                  </th>
                )}
                <td>
                  {prestamo.titulo}
                  <span className="text-tinta-suave block">{prestamo.codigo}</span>
                </td>
                <td>{formatearFecha(prestamo.fechaLimite)}</td>
                <td className="text-alerta font-bold">
                  {prestamo.diasAtraso} {prestamo.diasAtraso === 1 ? 'día' : 'días'}
                </td>
              </tr>
            ))}
          </tbody>
        ))}
      </Tabla>
    </div>
  )
}
