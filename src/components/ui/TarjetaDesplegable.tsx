import type { ReactNode } from 'react'

interface TarjetaDesplegableProps {
  titulo: ReactNode
  children: ReactNode
}

export function TarjetaDesplegable({ titulo, children }: TarjetaDesplegableProps) {
  return (
    <details className="border-borde rounded-2xl border-2 bg-white p-5">
      <summary className="min-h-12 cursor-pointer content-center font-bold">
        {titulo}
      </summary>
      <div className="space-y-4 pt-3">{children}</div>
    </details>
  )
}
