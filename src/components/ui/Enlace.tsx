import { Link, type LinkProps } from 'react-router-dom'

// Enlace de texto, con altura suficiente para tocarlo con el dedo.
export function Enlace(props: Omit<LinkProps, 'className'>) {
  return (
    <Link
      className="text-primario inline-flex min-h-12 items-center text-lg font-bold underline"
      {...props}
    />
  )
}
