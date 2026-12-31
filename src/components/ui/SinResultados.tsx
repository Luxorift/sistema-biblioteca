import { SearchX } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Icono } from './estilos'
import { Tarjeta } from './Tarjeta'

interface SinResultadosProps {
  titulo: string
  icono?: Icono
  children?: ReactNode
}

export function SinResultados({
  titulo,
  icono: Dibujo = SearchX,
  children,
}: SinResultadosProps) {
  return (
    <Tarjeta className="space-y-2 p-8 text-center">
      <Dibujo aria-hidden size={40} className="text-realce mx-auto" />
      <p className="font-titulo text-2xl font-bold">{titulo}</p>
      {children && <div className="text-tinta-suave space-y-4">{children}</div>}
    </Tarjeta>
  )
}
