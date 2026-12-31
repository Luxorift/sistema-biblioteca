import { ChevronDown } from 'lucide-react'
import type { ReactNode } from 'react'

interface TarjetaDesplegableProps {
  titulo: ReactNode
  children: ReactNode
}

export function TarjetaDesplegable({ titulo, children }: TarjetaDesplegableProps) {
  return (
    <details className="group border-borde shadow-tarjeta rounded-2xl border bg-white p-2">
      <summary className="hover:bg-suave flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 rounded-xl p-3 font-bold [&::-webkit-details-marker]:hidden">
        <span>{titulo}</span>
        <ChevronDown
          aria-hidden
          size={26}
          className="text-realce shrink-0 transition-transform group-open:rotate-180"
        />
      </summary>
      <div className="space-y-4 p-3">{children}</div>
    </details>
  )
}
