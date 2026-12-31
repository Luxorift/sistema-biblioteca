import { cn } from '@/lib/cn'
import { fondoGrafico, type ColorGrafico } from './colores'

export interface Parte {
  nombre: string
  valor: number
  color: ColorGrafico
}

// Un total repartido en partes. La lista de abajo es la leyenda y lleva los números.
export function BarraPartes({ partes }: { partes: Parte[] }) {
  const total = partes.reduce((suma, { valor }) => suma + valor, 0)
  return (
    <div className="space-y-4">
      <div aria-hidden className="flex h-6 gap-0.5 overflow-hidden rounded-lg">
        {partes
          .filter(({ valor }) => valor > 0)
          .map(({ nombre, valor, color }) => (
            <span
              key={nombre}
              title={`${nombre}: ${valor}`}
              className={cn('min-w-1', fondoGrafico[color])}
              style={{ flexGrow: valor, flexBasis: 0 }}
            />
          ))}
      </div>
      <ul className="divide-borde divide-y">
        {partes.map(({ nombre, valor, color }) => (
          <li key={nombre} className="flex items-center gap-3 py-2">
            <span
              aria-hidden
              className={cn('size-4 shrink-0 rounded', fondoGrafico[color])}
            />
            <span className="flex-1">{nombre}</span>
            <strong className="tabular-nums">{valor.toLocaleString('es-PE')}</strong>
            <span className="text-tinta-suave w-14 text-right tabular-nums">
              {porcentaje(valor, total)}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

// Nunca "0 %" si hay alguno ni "100 %" si falta alguno.
function porcentaje(valor: number, total: number): string {
  if (!valor) return '0 %'
  const exacto = (valor / total) * 100
  if (exacto < 1) return '< 1 %'
  return `${valor < total ? Math.min(99, Math.round(exacto)) : 100} %`
}
