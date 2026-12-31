import { Alert } from '@/components/ui/Alert'
import { TarjetaReserva } from './TarjetaReserva'
import { useReservas } from '../useReservas'

// Al recibir un libro, dice para quién hay que apartarlo.
export function ReservasPorEntregar({ materialId }: { materialId: number }) {
  const listas = (useReservas().data ?? []).filter(
    (reserva) => reserva.materialId === materialId && reserva.lista,
  )
  if (!listas.length) return null
  return (
    <section className="space-y-3" aria-label="Reservas de este material">
      <Alert>Aparta este libro: alguien lo reservó.</Alert>
      <ul className="space-y-3">
        {listas.map((reserva) => (
          <TarjetaReserva key={reserva.id} reserva={reserva} />
        ))}
      </ul>
    </section>
  )
}
