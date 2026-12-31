import { ChevronDown } from 'lucide-react'
import type { ReactNode } from 'react'
import { clasesBoton } from '@/components/ui/estilos'
import { Tabla } from '@/components/ui/Tabla'
import { Tarjeta } from '@/components/ui/Tarjeta'

interface TarjetaGraficoProps {
  titulo: string
  /** Qué se ve y para qué sirve, en una frase. */
  descripcion: string
  /** Si no hay nada que dibujar, se dice esto en lugar del gráfico. */
  vacio?: string | false
  /** Los mismos datos en tabla, cuando el gráfico no lleva todos los números escritos. */
  tabla?: { columnas: string[]; filas: (string | number)[][] }
  children: ReactNode
}

export function TarjetaGrafico({
  titulo,
  descripcion,
  vacio,
  tabla,
  children,
}: TarjetaGraficoProps) {
  return (
    // Sin color exacto, el navegador imprime los gráficos sin sus barras.
    <Tarjeta
      aria-label={titulo}
      className="break-inside-avoid [print-color-adjust:exact]"
    >
      <div>
        <h3 className="text-xl font-bold">{titulo}</h3>
        <p className="text-tinta-suave">{descripcion}</p>
      </div>
      {vacio ? <p className="bg-papel rounded-xl p-4">{vacio}</p> : children}
      {tabla && !vacio && (
        <details className="group print:hidden">
          <summary
            className={clasesBoton(
              'secundario',
              'list-none [&::-webkit-details-marker]:hidden',
            )}
          >
            <ChevronDown
              aria-hidden
              size={20}
              className="transition-transform group-open:rotate-180"
            />
            Ver los números
          </summary>
          <div className="pt-4">
            <Tabla columnas={tabla.columnas}>
              <tbody>
                {tabla.filas.map((fila, indice) => (
                  <tr key={indice}>
                    {fila.map((celda, columna) => (
                      <td key={columna}>{celda}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </Tabla>
          </div>
        </details>
      )}
    </Tarjeta>
  )
}
