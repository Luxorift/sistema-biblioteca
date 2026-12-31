import { ArrowLeft } from 'lucide-react'
import type { ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { cn } from '@/lib/cn'
import { seccionDeRuta } from '@/lib/secciones'
import { BotonEnlace } from './BotonEnlace'

interface EncabezadoPaginaProps {
  titulo: string
  descripcion?: string
  volverA?: string
  textoVolver?: string
  /** Botones propios de la pantalla, junto al de volver. */
  children?: ReactNode
}

// Lleva el icono y el color de su sección, los mismos del inicio: ayuda a ubicarse.
export function EncabezadoPagina({
  titulo,
  descripcion,
  volverA = '/',
  textoVolver = 'Volver al inicio',
  children,
}: EncabezadoPaginaProps) {
  const seccion = seccionDeRuta(useLocation().pathname)
  const Icono = seccion?.icono
  // En el celular, Inicio ya está siempre en el menú de abajo.
  const enMenuCelular = volverA === '/'
  return (
    <header className="flex flex-wrap items-start justify-between gap-4 lg:flex-nowrap print:hidden">
      <div className="flex items-start gap-4">
        {Icono && (
          <span
            className={cn(
              'mt-1 grid size-14 shrink-0 place-items-center rounded-2xl text-white max-sm:hidden',
              seccion.color,
            )}
          >
            <Icono aria-hidden size={30} />
          </span>
        )}
        <div>
          <h1 className="text-3xl font-bold">{titulo}</h1>
          {descripcion && (
            <p className="text-tinta-suave max-w-2xl text-lg">{descripcion}</p>
          )}
        </div>
      </div>
      <div
        className={cn('flex flex-wrap items-center gap-3 lg:shrink-0', {
          'max-sm:hidden': enMenuCelular && !children,
        })}
      >
        <BotonEnlace
          to={volverA}
          icono={ArrowLeft}
          className={cn({ 'max-sm:hidden': enMenuCelular })}
        >
          {textoVolver}
        </BotonEnlace>
        {children}
      </div>
    </header>
  )
}
