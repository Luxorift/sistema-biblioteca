import type { ReactNode } from 'react'
import { clasesTono, type Tono } from './estilos'

interface InsigniaProps {
  tono?: Tono
  children: ReactNode
}

// Etiqueta corta de estado o rol. El texto siempre acompaña al color.
export function Insignia({ tono = 'neutro', children }: InsigniaProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border-2 px-3 py-0.5 text-sm font-bold whitespace-nowrap ${clasesTono[tono]}`}
    >
      {children}
    </span>
  )
}
