import type { ComponentProps } from 'react'
import { clasesBoton, type VarianteBoton } from './estilos'

export interface ButtonProps extends ComponentProps<'button'> {
  variante?: VarianteBoton
}

export function Button({
  variante = 'primario',
  className,
  type = 'button',
  ...props
}: ButtonProps) {
  return <button type={type} className={clasesBoton(variante, className)} {...props} />
}
