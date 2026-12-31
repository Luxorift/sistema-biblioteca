import { BookDown, BookUp, Printer } from 'lucide-react'
import { BotonWhatsApp } from '@/components/ui/BotonWhatsApp'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { BotonEnlace } from '@/components/ui/BotonEnlace'
import { formatearFecha } from '@/lib/fechas'
import { nombrePersona } from '@/lib/nombrePersona'
import { nombreSalon } from '@/lib/salon'
import { mensajeAtraso } from '@/lib/whatsapp'
import type { ConsultaCredencial, PersonaCredencial } from '../types'

interface FichaPersonaProps {
  credencial: ConsultaCredencial
  textoPrestar: string
  onPrestar: (persona: PersonaCredencial) => void
}

const enDias = (dias: number) => `${dias} ${dias === 1 ? 'día' : 'días'}`

// Quién es la persona escaneada, qué debe y qué se puede hacer con ella ahora.
export function FichaPersona({ credencial, textoPrestar, onPrestar }: FichaPersonaProps) {
  const { persona, prestamos, pendientes, atrasados, maxDiasAtraso } = credencial
  const descripcion = [
    persona.codigo,
    persona.tipoPersona,
    nombreSalon(persona.grado, persona.seccion),
    persona.activo ? 'Persona activa' : 'Persona inactiva',
  ]
  return (
    <div className="space-y-4">
      <div>
        <h3 className="text-xl font-bold">
          {persona.nombres} {persona.apellidoPaterno} {persona.apellidoMaterno ?? ''}
        </h3>
        <p>{descripcion.filter(Boolean).join(' · ')}</p>
      </div>
      {!persona.activo && (
        <Alert>
          Esta persona está inactiva. Puedes revisar sus préstamos y registrar
          devoluciones, pero no prestarle nuevos materiales.
        </Alert>
      )}
      <p className="text-lg font-bold">
        Préstamos pendientes: {pendientes}. Atrasados: {atrasados}.
      </p>
      {atrasados > 0 && (
        <Alert>
          Hay préstamos atrasados. El mayor atraso es de {enDias(maxDiasAtraso)}.
        </Alert>
      )}
      <div className="flex flex-wrap gap-3">
        <Button
          icono={BookUp}
          disabled={!persona.activo}
          onClick={() => onPrestar(persona)}
        >
          {textoPrestar}
        </Button>
        {persona.celular && atrasados > 0 && (
          <BotonWhatsApp
            celular={persona.celular}
            destinatario={persona.nombres}
            mensaje={mensajeAtraso(
              nombrePersona(persona),
              prestamos.filter(({ estaAtrasado }) => estaAtrasado),
            )}
          />
        )}
      </div>
      {prestamos.length > 0 ? (
        <ul className="space-y-3" aria-label="Préstamos de la credencial">
          {prestamos.map((prestamo) => (
            <li
              key={prestamo.id}
              className="border-borde flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4"
            >
              <div>
                <p className="font-bold">
                  {prestamo.titulo} · {prestamo.codigo}
                </p>
                <p>
                  Límite: {formatearFecha(prestamo.fechaLimite, 'Sin fecha límite')}.{' '}
                  {prestamo.estaAtrasado
                    ? `Atrasado ${enDias(prestamo.diasAtraso)}.`
                    : 'Sin atraso.'}
                </p>
              </div>
              <BotonEnlace
                icono={BookDown}
                to={`/prestamos?tab=devolver&prestamoId=${prestamo.id}`}
              >
                Devolver {prestamo.codigo}
              </BotonEnlace>
            </li>
          ))}
        </ul>
      ) : (
        <div>
          <p>No tiene libros pendientes de devolución.</p>
          <BotonEnlace icono={Printer} to={`/constancia?codigo=${persona.codigo}`}>
            Imprimir constancia de no adeudo
          </BotonEnlace>
        </div>
      )}
    </div>
  )
}
