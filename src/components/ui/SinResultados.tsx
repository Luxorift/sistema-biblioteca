import type { ReactNode } from 'react'
import { Tarjeta } from './Tarjeta'

interface SinResultadosProps {
  titulo: string
  children?: ReactNode
}

export function SinResultados({ titulo, children }: SinResultadosProps) {
  return (
    <Tarjeta className="space-y-2 p-8 text-center">
      <p className="text-2xl font-bold">{titulo}</p>
      {children && <div className="text-tinta-suave">{children}</div>}
    </Tarjeta>
  )
}
