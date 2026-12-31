import { useState, type KeyboardEvent, type ReactNode } from 'react'
import { cn } from '@/lib/cn'

export interface PuntoEje {
  /** Texto breve bajo el eje: "ene". */
  corto: string
  /** Texto completo al señalarlo: "enero de 2027". */
  nombre: string
}

interface MarcoGraficoProps {
  /** Lo que cuenta el gráfico, para quien usa lector de pantalla. */
  etiqueta: string
  puntos: PuntoEje[]
  marcas: number[]
  /** Valores del punto señalado. */
  detalle: (indice: number) => ReactNode
  /** Barras o líneas, sabiendo cuál punto está señalado. */
  children: (senalado: number | null) => ReactNode
}

const MAXIMO_ROTULOS = 6

// Ejes, cuadrícula y globo de datos comunes a los gráficos en el tiempo. Se consulta con
// el ratón, tocando o con las flechas del teclado.
export function MarcoGrafico({
  etiqueta,
  puntos,
  marcas,
  detalle,
  children,
}: MarcoGraficoProps) {
  const [senalado, setSenalado] = useState<number | null>(null)
  const maximo = marcas[marcas.length - 1]
  const centro = (indice: number) => ((indice + 0.5) / puntos.length) * 100
  // Con muchos puntos se rotula uno de cada tantos; en el celular caben la mitad.
  const saltoCelular = Math.ceil(puntos.length / MAXIMO_ROTULOS)
  const salto = Math.ceil(puntos.length / (MAXIMO_ROTULOS * 2))

  const mover = (evento: KeyboardEvent) => {
    const avance = { ArrowRight: 1, ArrowLeft: -1 }[evento.key]
    if (!avance) return
    evento.preventDefault()
    setSenalado((actual) =>
      actual === null
        ? avance > 0
          ? 0
          : puntos.length - 1
        : Math.min(puntos.length - 1, Math.max(0, actual + avance)),
    )
  }

  return (
    <div className="grid grid-cols-[auto_1fr] gap-x-3 pt-6">
      <div aria-hidden className="relative h-56 min-w-6 text-right">
        {marcas.map((marca) => (
          <span
            key={marca}
            className="text-tinta-suave absolute right-0 translate-y-1/2 text-sm tabular-nums"
            style={{ bottom: `${(marca / maximo) * 100}%` }}
          >
            {marca.toLocaleString('es-PE')}
          </span>
        ))}
      </div>
      <div
        role="group"
        aria-label={etiqueta}
        tabIndex={0}
        className="relative h-56 rounded-sm"
        onKeyDown={mover}
        onBlur={() => setSenalado(null)}
        // Con el dedo el dato se queda hasta tocar otra cosa.
        onPointerLeave={({ pointerType }) => pointerType !== 'touch' && setSenalado(null)}
      >
        {marcas.map((marca) => (
          <span
            key={marca}
            className="border-borde absolute inset-x-0 border-t"
            style={{ bottom: `${(marca / maximo) * 100}%` }}
          />
        ))}
        {children(senalado)}
        {/* La zona sensible es toda la franja, no solo la marca. */}
        <div className="absolute inset-0 flex">
          {puntos.map((punto, indice) => (
            <span
              key={indice}
              className="flex-1"
              onPointerEnter={() => setSenalado(indice)}
              onPointerDown={() => setSenalado(indice)}
              data-punto={punto.nombre}
            />
          ))}
        </div>
        {senalado !== null && puntos[senalado] && (
          <div
            role="status"
            className="border-borde pointer-events-none absolute bottom-full z-1 mb-1 w-max max-w-60 rounded-xl border bg-white px-4 py-2 shadow-lg"
            style={{
              left: `${centro(senalado)}%`,
              transform: `translateX(-${centro(senalado)}%)`,
            }}
          >
            {detalle(senalado)}
            <p className="text-tinta-suave text-base">{puntos[senalado].nombre}</p>
          </div>
        )}
      </div>
      <div aria-hidden className="col-start-2 flex pt-2">
        {puntos.map((punto, indice) => (
          <span
            key={indice}
            className={cn(
              'text-tinta-suave flex w-0 flex-1 justify-center text-sm whitespace-nowrap',
              indice % saltoCelular !== 0 && 'max-sm:invisible',
              indice % salto !== 0 && 'invisible',
            )}
          >
            {punto.corto}
          </span>
        ))}
      </div>
    </div>
  )
}
