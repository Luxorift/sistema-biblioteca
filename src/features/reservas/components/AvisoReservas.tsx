import { Alert } from '@/components/ui/Alert'
import { nombrePersona } from '@/lib/nombrePersona'
import { useReservas } from '../useReservas'

interface AvisoReservasProps {
  materialId: number
  personaId?: number
  /** Copias que se pueden prestar ahora. Al renovar no se indica. */
  disponibles?: number
}

// Antes de prestar o renovar, recuerda si otra persona espera ese material. No lo impide.
export function AvisoReservas({
  materialId,
  personaId,
  disponibles = 0,
}: AvisoReservasProps) {
  // Quien ya tiene una copia esperándole en la biblioteca no necesita esta.
  const reservas = (useReservas().data ?? []).filter(
    (reserva) => reserva.materialId === materialId && (disponibles > 0 || !reserva.lista),
  )
  const propia = reservas.find(({ persona }) => persona.id === personaId)
  const antes = reservas.filter(({ turno }) => !propia || turno < propia.turno)
  if (!antes.length || antes.length < disponibles) return null
  return (
    <Alert>
      {antes.length === 1
        ? 'Otra persona reservó'
        : `${antes.length} personas reservaron`}{' '}
      este material y {antes.length === 1 ? 'tiene' : 'tienen'} el turno:{' '}
      {antes.map(({ persona }) => nombrePersona(persona)).join(', ')}.
    </Alert>
  )
}
