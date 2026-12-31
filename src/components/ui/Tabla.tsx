import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

interface TablaProps {
  columnas: ReactNode[]
  /** Ancho mínimo (clase min-w-*): en pantallas angostas la tabla se desliza. */
  anchoMinimo?: string
  /** Uno o más <tbody>. Los márgenes y las líneas entre filas los pone la tabla. */
  children: ReactNode
}

export function Tabla({ columnas, anchoMinimo, children }: TablaProps) {
  return (
    <div className="border-borde overflow-x-auto rounded-2xl border-2 bg-white print:overflow-visible print:rounded-none">
      <table
        className={cn(
          'w-full border-collapse text-left',
          '[&_tbody_tr]:border-borde [&_tbody_tr]:border-t-2 [&_td]:p-4 [&_td_button]:whitespace-nowrap [&_th]:p-4',
          'print:min-w-0 print:[&_td]:p-2 print:[&_th]:p-2',
          anchoMinimo,
        )}
      >
        <thead className="bg-papel">
          <tr>
            {columnas.map((columna, indice) => (
              <th key={indice}>{columna}</th>
            ))}
          </tr>
        </thead>
        {children}
      </table>
    </div>
  )
}
