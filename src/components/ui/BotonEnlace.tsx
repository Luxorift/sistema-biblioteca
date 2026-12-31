import { Link, type LinkProps } from 'react-router-dom'
import { clasesBoton, type VarianteBoton } from './estilos'

interface BotonEnlaceProps extends LinkProps {
  variante?: VarianteBoton
  className?: string
}

// Enlace con aspecto de botón: lleva a otra pantalla.
export function BotonEnlace({
  variante = 'secundario',
  className,
  ...props
}: BotonEnlaceProps) {
  return <Link className={clasesBoton(variante, className)} {...props} />
}
