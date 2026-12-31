import { MoveHorizontal } from 'lucide-react'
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
    <div className="space-y-2">
      {anchoMinimo && (
        <p className="text-tinta-suave flex items-center gap-2 text-base md:hidden print:hidden">
          <MoveHorizontal aria-hidden size={20} className="shrink-0" />
          Desliza la tabla hacia los lados para ver todos los botones.
        </p>
      )}
      <div className="border-borde shadow-tarjeta overflow-x-auto rounded-2xl border bg-white print:overflow-visible print:rounded-none">
        <table
          className={cn(
            'w-full border-collapse text-left',
            '[&_tbody_tr]:border-borde [&_tbody_tr:hover]:bg-papel [&_tbody_tr]:border-t [&_td]:p-4 [&_td_a]:whitespace-nowrap [&_td_button]:whitespace-nowrap [&_th]:p-4',
            'print:min-w-0 print:[&_td]:p-2 print:[&_th]:p-2',
            anchoMinimo,
          )}
        >
          <thead className="bg-suave print:bg-transparent">
            <tr>
              {columnas.map((columna, indice) => (
                <th key={indice}>{columna}</th>
              ))}
            </tr>
          </thead>
          {children}
        </table>
      </div>
    </div>
  )
}
