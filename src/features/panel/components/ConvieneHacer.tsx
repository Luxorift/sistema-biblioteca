import {
  BellRing,
  BookmarkPlus,
  CalendarClock,
  CircleCheck,
  Clock,
  MapPin,
  Wrench,
} from 'lucide-react'
import { BotonEnlace } from '@/components/ui/BotonEnlace'
import type { Icono } from '@/components/ui/estilos'
import { Tarjeta } from '@/components/ui/Tarjeta'
import type { Situacion } from '../calcularPanel'

interface ConvieneHacerProps {
  situacion: Situacion
  enReparacion: number
  sinUbicacion: number
  esperandoCopia: number
}

interface Consejo {
  cantidad: number
  icono: Icono
  uno: string
  varios: string
  accion: string
  a: string
}

// Traduce los números a tareas, de la más urgente a la que puede esperar.
export function ConvieneHacer({
  situacion,
  enReparacion,
  sinUbicacion,
  esperandoCopia,
}: ConvieneHacerProps) {
  const consejos: Consejo[] = [
    {
      cantidad: situacion.muyAtrasados,
      icono: Clock,
      uno: 'libro lleva más de un mes de atraso. Reclámalo antes de que se pierda.',
      varios:
        'libros llevan más de un mes de atraso. Reclámalos antes de que se pierdan.',
      accion: 'Ver morosos',
      a: '/reportes',
    },
    {
      cantidad: situacion.reservasListas,
      icono: BellRing,
      uno: 'persona reservó un libro que ya puede recoger.',
      varios: 'personas reservaron un libro que ya pueden recoger.',
      accion: 'Ver reservas',
      a: '/reservas',
    },
    {
      cantidad: esperandoCopia,
      icono: BookmarkPlus,
      uno: 'título no alcanza: hay gente esperándolo. Conviene conseguir más copias.',
      varios:
        'títulos no alcanzan: hay gente esperándolos. Conviene conseguir más copias.',
      accion: 'Ver cuáles',
      a: '/panel?tab=libros',
    },
    {
      cantidad: situacion.olvidados,
      icono: CalendarClock,
      uno: 'libro salió hace más de un mes sin fecha límite. Pregunta si aún lo usan.',
      varios:
        'libros salieron hace más de un mes sin fecha límite. Pregunta si aún los usan.',
      accion: 'Ver préstamos',
      a: '/prestamos?tab=devolver&mostrar=sin-limite',
    },
    {
      cantidad: enReparacion,
      icono: Wrench,
      uno: 'copia está en reparación. Si ya la arreglaste, márcala como disponible.',
      varios:
        'copias están en reparación. Si ya las arreglaste, márcalas como disponibles.',
      accion: 'Ver copias',
      a: '/ejemplares?estado=en_reparacion',
    },
    {
      cantidad: sinUbicacion,
      icono: MapPin,
      uno: 'copia no tiene estante anotado. Será difícil encontrarla.',
      varios: 'copias no tienen estante anotado. Será difícil encontrarlas.',
      accion: 'Ver copias',
      a: '/ejemplares?estado=sin-estante',
    },
  ].filter(({ cantidad }) => cantidad > 0)

  return (
    <Tarjeta aria-label="Lo que conviene hacer" className="break-inside-avoid">
      <h3 className="text-xl font-bold">Lo que conviene hacer</h3>
      {consejos.length ? (
        <ul className="divide-borde divide-y">
          {consejos.map(({ cantidad, icono: Dibujo, uno, varios, accion, a }) => (
            <li key={uno} className="flex flex-wrap items-center gap-x-4 gap-y-3 py-4">
              <Dibujo aria-hidden size={26} className="text-realce shrink-0" />
              <p className="min-w-52 flex-1">
                <strong>{cantidad.toLocaleString('es-PE')}</strong>{' '}
                {cantidad === 1 ? uno : varios}
              </p>
              <BotonEnlace to={a} className="print:hidden">
                {accion}
              </BotonEnlace>
            </li>
          ))}
        </ul>
      ) : (
        <p className="flex items-center gap-3">
          <CircleCheck aria-hidden size={26} className="text-realce shrink-0" />
          Todo en orden: no hay nada pendiente.
        </p>
      )}
    </Tarjeta>
  )
}
