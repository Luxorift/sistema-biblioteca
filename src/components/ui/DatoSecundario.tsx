import type { ReactNode } from 'react'

/** Dato de apoyo bajo el principal de una celda: ahorra una columna. */
export function DatoSecundario({ children }: { children: ReactNode }) {
  return <span className="text-tinta-suave block font-normal">{children}</span>
}
