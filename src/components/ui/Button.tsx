import type { ComponentProps } from 'react'
import { clasesBoton, type Icono, type VarianteBoton } from './estilos'

export interface ButtonProps extends ComponentProps<'button'> {
  variante?: VarianteBoton
  icono?: Icono
}

export function Button({
  variante = 'primario',
  icono: Dibujo,
  className,
  type = 'button',
  children,
  ...props
}: ButtonProps) {
  return (
    <button type={type} className={clasesBoton(variante, className)} {...props}>
      {Dibujo && <Dibujo aria-hidden size={20} />}
      {children}
    </button>
  )
}
