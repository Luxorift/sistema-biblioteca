import type { ReactNode } from 'react'
import { BotonEnlace } from './BotonEnlace'
import { Tarjeta } from './Tarjeta'

interface ResumenOperacionProps {
  titulo: string
  descripcion: string
  children: ReactNode
  /** Qué se puede hacer a continuación. "Ir al inicio" se agrega siempre. */
  acciones: ReactNode
}

// Confirmación de que algo quedó registrado: material, préstamo o devolución.
export function ResumenOperacion({
  titulo,
  descripcion,
  children,
  acciones,
}: ResumenOperacionProps) {
  return (
    <Tarjeta destacada className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold">{titulo}</h2>
        <p className="text-tinta-suave text-xl">{descripcion}</p>
      </div>
      {children}
      <div className="flex flex-wrap gap-3">
        {acciones}
        <BotonEnlace to="/">Ir al inicio</BotonEnlace>
      </div>
    </Tarjeta>
  )
}
