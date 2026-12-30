import { Printer } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Select } from '@/components/ui/Select'
import type { PrestamoHistorico } from '@/features/prestamos'
import { fechaBiblioteca, formatearFecha } from '@/lib/fechas'
import { agruparMorosos } from '../calcularReportes'

export function ListaMorosos({ prestamos }: { prestamos: PrestamoHistorico[] }) {
  const [tipo, setTipo] = useState('')
  const morosos = useMemo(() => agruparMorosos(prestamos), [prestamos])
  const tipos = [...new Set(morosos.map(({ tipoPersona }) => tipoPersona))].sort()
  const visibles = morosos.filter(({ tipoPersona }) => !tipo || tipoPersona === tipo)
  const materiales = visibles.reduce((suma, moroso) => suma + moroso.prestamos.length, 0)

  if (!morosos.length)
    return (
      <section className="border-borde rounded-2xl border-2 bg-white p-8 text-center">
        <h2 className="text-2xl font-bold">Nadie tiene materiales atrasados</h2>
        <p className="text-tinta-suave mt-2">
          Aquí aparece quien no devolvió a tiempo un préstamo con fecha límite.
        </p>
      </section>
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
        <Button onClick={() => window.print()}>
          <Printer aria-hidden size={20} />
          Imprimir lista
        </Button>
      </div>
      <div>
        <h2 className="text-2xl font-bold">
          Materiales atrasados al {formatearFecha(fechaBiblioteca())}
          {tipo && ` · ${tipo}`}
        </h2>
        <p className="text-tinta-suave">
          {visibles.length} {visibles.length === 1 ? 'persona' : 'personas'} ·{' '}
          {materiales} {materiales === 1 ? 'material' : 'materiales'}
        </p>
      </div>
      <div className="border-borde overflow-x-auto rounded-2xl border-2 bg-white print:overflow-visible print:rounded-none">
        <table className="w-full min-w-200 border-collapse text-left print:min-w-0">
          <thead className="bg-papel">
            <tr>
              <th className="p-4 print:p-2">Persona</th>
              <th className="p-4 print:p-2">Material</th>
              <th className="p-4 print:p-2">Debía devolver</th>
              <th className="p-4 print:p-2">Atraso</th>
            </tr>
          </thead>
          {visibles.map((moroso) => (
            <tbody key={moroso.personaId} className="break-inside-avoid">
              {moroso.prestamos.map((prestamo, indice) => (
                <tr key={prestamo.id} className="border-borde border-t-2 align-top">
                  {indice === 0 && (
                    <th
                      scope="rowgroup"
                      rowSpan={moroso.prestamos.length}
                      className="p-4 font-normal print:p-2"
                    >
                      <strong className="block">{moroso.persona}</strong>
                      <span className="text-tinta-suave">
                        DNI {moroso.dni} · {moroso.tipoPersona}
                      </span>
                    </th>
                  )}
                  <td className="p-4 print:p-2">
                    {prestamo.titulo}
                    <span className="text-tinta-suave block">{prestamo.codigo}</span>
                  </td>
                  <td className="p-4 print:p-2">
                    {formatearFecha(prestamo.fechaLimite)}
                  </td>
                  <td className="text-peligro p-4 font-bold print:p-2">
                    {prestamo.diasAtraso} {prestamo.diasAtraso === 1 ? 'día' : 'días'}
                  </td>
                </tr>
              ))}
            </tbody>
          ))}
        </table>
      </div>
    </div>
  )
}
