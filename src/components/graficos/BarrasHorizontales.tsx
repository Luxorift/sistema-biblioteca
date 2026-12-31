import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/cn'
import { fondoGrafico, type ColorGrafico } from './colores'

export interface FilaBarra {
  id: string | number
  nombre: string
  valor: number
  /** Lo que se lee al final de la fila; si falta, el valor. */
  texto?: string
  /** Pantalla con el detalle: la fila se convierte en botón. */
  a?: string
}

interface BarrasHorizontalesProps {
  filas: FilaBarra[]
  color?: ColorGrafico
  /** Valor de la barra llena. Si se indica, se dibuja el fondo que falta por llenar. */
  maximo?: number
}

// Cada fila lleva su nombre y su número escritos: la barra solo ayuda a comparar.
export function BarrasHorizontales({
  filas,
  color = 'verde',
  maximo,
}: BarrasHorizontalesProps) {
  const hayEnlaces = filas.some(({ a }) => a)
  const tope = maximo ?? Math.max(1, ...filas.map(({ valor }) => valor))
  return (
    <ul
      className={cn(
        'grid grid-cols-1 gap-3',
        hayEnlaces && 'lg:grid-cols-2 print:grid-cols-2',
      )}
    >
      {filas.map(({ id, nombre, valor, texto, a }) => {
        const contenido = (
          <>
            <span className="flex items-baseline justify-between gap-4">
              <span className="min-w-0 leading-snug break-words">{nombre}</span>
              <span className="flex shrink-0 items-center gap-2 font-bold">
                {texto ?? valor}
                {a && <ArrowRight aria-hidden size={20} className="print:hidden" />}
              </span>
            </span>
            <span
              aria-hidden
              className={cn('mt-1.5 block h-3 rounded-r', maximo && 'bg-borde')}
            >
              <span
                className={cn('block h-full rounded-r', fondoGrafico[color])}
                style={{ width: `${(valor / tope) * 100}%` }}
              />
            </span>
          </>
        )
        return (
          <li key={id} className="break-inside-avoid">
            {a ? (
              <Link
                to={a}
                className="border-borde-campo hover:border-realce hover:bg-suave block rounded-xl border-2 px-4 py-3 transition-colors"
              >
                {contenido}
              </Link>
            ) : (
              // Mismo margen que las filas con botón, para comparar las barras.
              <div className={cn(hayEnlaces && 'border-2 border-transparent px-4 py-3')}>
                {contenido}
              </div>
            )}
          </li>
        )
      })}
    </ul>
  )
}
