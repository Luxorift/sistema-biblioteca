import { MoveHorizontal } from 'lucide-react'

interface MapaCalorProps {
  /** Título de la primera columna. */
  esquina: string
  columnas: string[]
  filas: { nombre: string; valores: number[] }[]
}

// Tabla sombreada: más oscuro es más. Hasta 50 % de color, para leer siempre el número.
export function MapaCalor({ esquina, columnas, filas }: MapaCalorProps) {
  const maximo = Math.max(1, ...filas.flatMap(({ valores }) => valores))
  return (
    <div className="space-y-2">
      <p className="text-tinta-suave flex items-center gap-2 text-base md:hidden print:hidden">
        <MoveHorizontal aria-hidden size={20} className="shrink-0" />
        Desliza hacia los lados para ver todas las columnas.
      </p>
      <div className="overflow-x-auto print:overflow-visible">
        <table className="w-full border-separate border-spacing-0.5 text-base">
          <thead>
            <tr>
              <th className="p-2 text-left align-bottom">{esquina}</th>
              {columnas.map((columna) => (
                <th key={columna} className="min-w-24 p-2 align-bottom font-normal">
                  {columna}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filas.map(({ nombre, valores }) => (
              <tr key={nombre}>
                <th scope="row" className="p-2 text-left whitespace-nowrap">
                  {nombre}
                </th>
                {valores.map((valor, indice) => (
                  <td
                    key={columnas[indice]}
                    className="rounded p-2 text-center font-bold tabular-nums"
                    style={{
                      backgroundColor: `color-mix(in srgb, var(--color-grafico-verde) ${valor ? 8 + (valor / maximo) * 42 : 0}%, transparent)`,
                    }}
                  >
                    {valor || <span className="text-tinta-suave font-normal">0</span>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
