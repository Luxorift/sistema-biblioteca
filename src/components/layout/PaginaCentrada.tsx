import type { ReactNode } from 'react'

interface PaginaCentradaProps {
  titulo: string
  children: ReactNode
}

// Pantallas sueltas, fuera del marco del sistema: accesos y errores.
export function PaginaCentrada({ titulo, children }: PaginaCentradaProps) {
  return (
    <main className="mx-auto grid min-h-dvh max-w-xl content-center gap-6 p-6">
      <h1 className="text-3xl font-bold">{titulo}</h1>
      {children}
    </main>
  )
}
