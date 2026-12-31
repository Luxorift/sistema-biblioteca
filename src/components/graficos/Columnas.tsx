import { cn } from '@/lib/cn'
import { fondoGrafico, type ColorGrafico } from './colores'
import { marcasDelEje } from './escala'
import { MarcoGrafico, type PuntoEje } from './MarcoGrafico'

export interface DatoColumna extends PuntoEje {
  valor: number
}

interface ColumnasProps {
  etiqueta: string
  datos: DatoColumna[]
  /** Singular y plural de lo que se cuenta. */
  unidad: [string, string]
  color?: ColorGrafico
}

// Con más columnas los números se montarían: se rotula solo la mayor.
const MAXIMO_CON_NUMEROS = 12

export function Columnas({ etiqueta, datos, unidad, color = 'verde' }: ColumnasProps) {
  const maximo = Math.max(...datos.map(({ valor }) => valor))
  const marcas = marcasDelEje(maximo)
  const tope = marcas[marcas.length - 1]
  const mayor = datos.findIndex(({ valor }) => valor === maximo)
  const conNumero = (indice: number) =>
    datos[indice].valor > 0 && (datos.length <= MAXIMO_CON_NUMEROS || indice === mayor)

  return (
    <MarcoGrafico
      etiqueta={etiqueta}
      puntos={datos}
      marcas={marcas}
      detalle={(indice) => (
        <p className="text-xl font-bold">
          {datos[indice].valor} {datos[indice].valor === 1 ? unidad[0] : unidad[1]}
        </p>
      )}
    >
      {(senalado) => (
        <div className="absolute inset-0 flex items-end">
          {datos.map(({ valor }, indice) => (
            <span
              key={indice}
              className="relative flex h-full flex-1 items-end justify-center px-px"
            >
              <span
                className={cn(
                  'w-full max-w-6 rounded-t transition-opacity',
                  fondoGrafico[color],
                  senalado !== null && senalado !== indice && 'opacity-55',
                )}
                style={{ height: `${(valor / tope) * 100}%` }}
              />
              {conNumero(indice) && (
                <span
                  className="absolute text-sm font-bold"
                  style={{ bottom: `calc(${(valor / tope) * 100}% + 2px)` }}
                >
                  {valor}
                </span>
              )}
            </span>
          ))}
        </div>
      )}
    </MarcoGrafico>
  )
}
