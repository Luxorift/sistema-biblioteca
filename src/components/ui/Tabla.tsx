import { MoveHorizontal } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

interface TablaProps {
  columnas: ReactNode[]
  /** Ancho mínimo (clase min-w-*): en pantallas angostas la tabla se desliza. */
  anchoMinimo?: string
  /** La última columna lleva botones: queda a la vista aunque la tabla no quepa. */
  accionesFijas?: boolean
  /** Uno o más <tbody>. Los márgenes y las líneas entre filas los pone la tabla. */
  children: ReactNode
}

export function Tabla({ columnas, anchoMinimo, accionesFijas, children }: TablaProps) {
  return (
    <div className="space-y-2">
      {anchoMinimo && (
        <p className="text-tinta-suave flex items-center gap-2 text-base lg:hidden print:hidden">
          <MoveHorizontal aria-hidden size={20} className="shrink-0" />
          Desliza la tabla hacia los lados para ver todos los botones.
        </p>
      )}
      <div className="border-borde shadow-tarjeta overflow-x-auto rounded-2xl border bg-white print:overflow-visible print:rounded-none">
        <table
          className={cn(
            'w-full border-collapse text-left',
            '[&_tbody_tr]:border-borde [&_tbody_tr:hover]:bg-papel [&_tbody_tr]:border-t [&_td]:p-4 [&_td_a]:whitespace-nowrap [&_td_button]:whitespace-nowrap [&_th]:p-4',
            '[&_td]:px-3 xl:[&_td]:px-4 [&_th]:px-3 xl:[&_th]:px-4',
            'print:min-w-0 print:[&_td]:p-2 print:[&_th]:p-2',
            anchoMinimo,
            // En el celular taparía casi toda la tabla: ahí se desliza.
            accionesFijas && [
              'md:[&_td:last-child]:sticky md:[&_td:last-child]:right-0 md:[&_th:last-child]:sticky md:[&_th:last-child]:right-0',
              'md:[&_td:last-child]:bg-superficie md:[&_th:last-child]:bg-suave md:[&_tr:hover_td:last-child]:bg-papel',
              // La sombra avisa de que hay columnas debajo.
              'md:[&_td:last-child]:shadow-[-8px_0_8px_-8px_rgb(0_0_0/0.3)]',
              'print:[&_td]:static print:[&_th]:static',
            ],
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
