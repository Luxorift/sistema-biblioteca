import { CircleAlert, CircleCheck } from 'lucide-react'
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
  const Dibujo = esExito ? CircleCheck : CircleAlert
  return (
    <div
      role={esExito ? 'status' : 'alert'}
      className={`flex items-start gap-3 rounded-xl border-2 p-4 text-lg font-bold ${clasesTono[esExito ? 'exito' : 'peligro']}`}
    >
      <Dibujo aria-hidden size={24} className="mt-0.5 shrink-0" />
      <div className="min-w-0">{children}</div>
    </div>
  )
}
