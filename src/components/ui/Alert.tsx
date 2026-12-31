import type { ReactNode } from 'react'
import { clasesTono } from './estilos'

interface AlertProps {
  /** "exito" confirma que algo salió bien; "error" (por defecto) avisa de un problema. */
  variante?: 'error' | 'exito'
  children: ReactNode
}

// Aviso accesible con alto contraste en tema claro y oscuro.
export function Alert({ variante = 'error', children }: AlertProps) {
  const esExito = variante === 'exito'
  return (
    <div
      role={esExito ? 'status' : 'alert'}
      className={`rounded-xl border-2 p-4 text-lg font-bold shadow-xs ${clasesTono[esExito ? 'exito' : 'peligro']}`}
    >
      {children}
    </div>
  )
}
