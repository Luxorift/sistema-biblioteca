import { CircleCheck, House } from 'lucide-react'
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
        <h2 className="flex items-center gap-3 text-2xl font-bold">
          <CircleCheck aria-hidden size={34} className="text-realce shrink-0" />
          {titulo}
        </h2>
        <p className="text-tinta-suave text-xl">{descripcion}</p>
      </div>
      {children}
      <div className="flex flex-wrap gap-3">
        {acciones}
        <BotonEnlace icono={House} to="/">
          Ir al inicio
        </BotonEnlace>
      </div>
    </Tarjeta>
  )
}
