import type { ReactNode } from 'react'

interface AlertProps {
  /** "exito" confirma que algo salió bien; "error" (por defecto) avisa de un problema. */
  variante?: 'error' | 'exito'
  children: ReactNode
}

const estilos = {
  error:
    'border-peligro text-peligro bg-white dark:border-red-500 dark:bg-red-950/30 dark:text-red-300',
  exito:
    'border-green-600 bg-green-50 text-green-900 dark:border-green-500 dark:bg-green-950/40 dark:text-green-200',
}

// Aviso accesible con alto contraste en tema claro y oscuro.
export function Alert({ variante = 'error', children }: AlertProps) {
  return (
    <div
      role={variante === 'exito' ? 'status' : 'alert'}
      className={`rounded-xl border-2 p-4 text-lg font-bold shadow-xs ${estilos[variante]}`}
    >
      {children}
    </div>
  )
}
