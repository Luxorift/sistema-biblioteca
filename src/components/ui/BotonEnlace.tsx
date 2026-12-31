import { Link, type LinkProps } from 'react-router-dom'
import { clasesBoton, type Icono, type VarianteBoton } from './estilos'

interface BotonEnlaceProps extends LinkProps {
  variante?: VarianteBoton
  icono?: Icono
  className?: string
}

// Enlace con aspecto de botón: lleva a otra pantalla.
export function BotonEnlace({
  variante = 'secundario',
  icono: Dibujo,
  className,
  children,
  ...props
}: BotonEnlaceProps) {
  return (
    <Link className={clasesBoton(variante, className)} {...props}>
      {Dibujo && <Dibujo aria-hidden size={20} />}
      {children}
    </Link>
  )
}
