import { BellRing, CircleCheck, Clock } from 'lucide-react'
import { BotonEnlace } from '@/components/ui/BotonEnlace'
import { Tarjeta } from '@/components/ui/Tarjeta'
import { usePrestamosPendientes } from '@/features/devoluciones/useDevoluciones'
import { useReservas } from '@/features/reservas/useReservas'
import { fechaBiblioteca } from '@/lib/fechas'

// Lo que no puede esperar: libros sin devolver y reservas que ya se pueden entregar.
export function PorAtender() {
  const prestamos = usePrestamosPendientes()
  const reservas = useReservas()
  if (!prestamos.data || !reservas.data) return null

  const hoy = fechaBiblioteca()
  const atrasados = prestamos.data.filter(
    ({ fechaLimite }) => fechaLimite && fechaLimite < hoy,
  ).length
  const listas = reservas.data.filter(({ lista }) => lista).length

  return (
    <Tarjeta aria-label="Por atender">
      <h2 className="text-2xl font-bold">Por atender</h2>
      {!atrasados && !listas && (
        <p className="flex items-center gap-3 text-lg">
          <CircleCheck aria-hidden size={26} className="text-realce shrink-0" />
          Todo al día: no hay libros atrasados ni reservas por entregar.
        </p>
      )}
      {atrasados > 0 && (
        <BotonEnlace
          to="/reportes"
          icono={Clock}
          variante="peligro-suave"
          className="w-full justify-start text-left"
        >
          {atrasados === 1 ? '1 libro atrasado' : `${atrasados} libros atrasados`}
        </BotonEnlace>
      )}
      {listas > 0 && (
        <BotonEnlace
          to="/reservas"
          icono={BellRing}
          className="w-full justify-start text-left"
        >
          {listas === 1 ? '1 reserva por entregar' : `${listas} reservas por entregar`}
        </BotonEnlace>
      )}
    </Tarjeta>
  )
}
