import { useId, type ComponentProps } from 'react'
import { clasesCampo } from './estilos'

export interface SelectProps extends ComponentProps<'select'> {
  label: string
  error?: string
  children: React.ReactNode
}

export function Select({ label, error, className, id, children, ...props }: SelectProps) {
  const autoId = useId()
  const campoId = id ?? autoId
  const errorId = `${campoId}-error`

  return (
    <div className="space-y-2">
      <label htmlFor={campoId} className="block text-lg font-bold">
        {label}
      </label>
      <select
        id={campoId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={clasesCampo(Boolean(error), className)}
        {...props}
      >
        {children}
      </select>
      {error && (
        <p id={errorId} className="text-alerta text-base font-bold">
          {error}
        </p>
      )}
    </div>
  )
}
