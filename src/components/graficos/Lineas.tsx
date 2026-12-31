import { cn } from '@/lib/cn'
import { fondoGrafico, type ColorGrafico } from './colores'
import { marcasDelEje } from './escala'
import { MarcoGrafico, type PuntoEje } from './MarcoGrafico'

export interface SerieLinea {
  nombre: string
  color: ColorGrafico
  /** Uno por punto; null si todavía no llega esa fecha. */
  valores: (number | null)[]
}

interface LineasProps {
  etiqueta: string
  puntos: PuntoEje[]
  series: SerieLinea[]
}

const trazo: Record<ColorGrafico, string> = {
  verde: 'stroke-grafico-verde',
  azul: 'stroke-grafico-azul',
  ambar: 'stroke-grafico-ambar',
  rojo: 'stroke-grafico-rojo',
  gris: 'stroke-grafico-gris',
}

export function Lineas({ etiqueta, puntos, series }: LineasProps) {
  const marcas = marcasDelEje(
    Math.max(...series.flatMap(({ valores }) => valores.map((valor) => valor ?? 0))),
  )
  const tope = marcas[marcas.length - 1]
  const x = (indice: number) => ((indice + 0.5) / puntos.length) * 100
  const y = (valor: number) => (valor / tope) * 100

  return (
    <div>
      <ul className="flex flex-wrap gap-x-6 gap-y-1">
        {series.map(({ nombre, color }) => (
          <li key={nombre} className="flex items-center gap-2">
            <span aria-hidden className={cn('h-1 w-6 rounded', fondoGrafico[color])} />
            {nombre}
          </li>
        ))}
      </ul>
      <MarcoGrafico
        etiqueta={etiqueta}
        puntos={puntos}
        marcas={marcas}
        detalle={(indice) =>
          series.map(({ nombre, color, valores }) => (
            <p key={nombre} className="flex items-center gap-2">
              <span aria-hidden className={cn('h-1 w-4 rounded', fondoGrafico[color])} />
              <strong>{valores[indice] ?? '—'}</strong> {nombre}
            </p>
          ))
        }
      >
        {(senalado) => (
          <>
            {senalado !== null && (
              <span
                className="border-tinta-suave absolute inset-y-0 border-l"
                style={{ left: `${x(senalado)}%` }}
              />
            )}
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="absolute inset-0 size-full overflow-visible"
            >
              {series.map(({ nombre, color, valores }) => (
                <polyline
                  key={nombre}
                  fill="none"
                  strokeWidth={2}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                  className={trazo[color]}
                  points={valores
                    .flatMap((valor, indice) =>
                      valor === null ? [] : [`${x(indice)},${100 - y(valor)}`],
                    )
                    .join(' ')}
                />
              ))}
            </svg>
            {series.map(({ nombre, color, valores }) =>
              valores.map(
                (valor, indice) =>
                  valor !== null && (
                    <span
                      key={`${nombre}-${indice}`}
                      className={cn(
                        'ring-superficie absolute size-2.5 -translate-x-1/2 translate-y-1/2 rounded-full ring-2',
                        fondoGrafico[color],
                      )}
                      style={{ left: `${x(indice)}%`, bottom: `${y(valor)}%` }}
                    />
                  ),
              ),
            )}
          </>
        )}
      </MarcoGrafico>
    </div>
  )
}
