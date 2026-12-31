import { ArrowLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { BotonEnlace } from './BotonEnlace'

interface EncabezadoPaginaProps {
  titulo: string
  descripcion?: string
  volverA?: string
  textoVolver?: string
  /** Botones propios de la pantalla, junto al de volver. */
  children?: ReactNode
}

export function EncabezadoPagina({
  titulo,
  descripcion,
  volverA = '/',
  textoVolver = 'Volver al inicio',
  children,
}: EncabezadoPaginaProps) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-4 lg:flex-nowrap print:hidden">
      <div>
        <h1 className="text-3xl font-bold">{titulo}</h1>
        {descripcion && <p className="text-tinta-suave text-xl">{descripcion}</p>}
      </div>
      <div className="flex flex-wrap items-center gap-3 lg:shrink-0">
        <BotonEnlace to={volverA}>
          <ArrowLeft aria-hidden size={20} />
          {textoVolver}
        </BotonEnlace>
        {children}
      </div>
    </header>
  )
}
