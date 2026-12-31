import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/cn'
import type { Seccion } from '@/lib/secciones'

// Uso diario: bloque grande del color de la sección, para reconocerlo de lejos.
export function ActionTile({ seccion }: { seccion: Seccion }) {
  const Icono = seccion.icono
  return (
    <Link
      to={seccion.ruta}
      className={cn(
        'group shadow-tarjeta flex min-h-44 flex-col justify-between gap-6 rounded-3xl p-6 text-white transition-all duration-200 hover:-translate-y-1 hover:shadow-xl active:translate-y-0 active:scale-[0.99]',
        seccion.color,
      )}
    >
      <span className="flex items-start justify-between">
        <Icono aria-hidden size={48} strokeWidth={2} />
        <span
          aria-hidden
          className="grid size-12 place-items-center rounded-full bg-white/20 transition-transform group-hover:translate-x-1"
        >
          <ArrowRight size={26} />
        </span>
      </span>
      <span>
        <span className="font-titulo block text-3xl leading-tight font-bold">
          {seccion.titulo}
        </span>
        <span className="mt-1.5 block text-lg leading-snug">{seccion.descripcion}</span>
      </span>
    </Link>
  )
}

// Lo que se usa de vez en cuando: más compacto, con el mismo color en el icono.
export function ActionTileCompacta({ seccion }: { seccion: Seccion }) {
  const Icono = seccion.icono
  return (
    <Link
      to={seccion.ruta}
      className="group border-borde shadow-tarjeta hover:border-realce flex min-h-28 items-center gap-4 rounded-2xl border bg-white p-4 transition-all duration-200 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.99]"
    >
      <span
        className={cn(
          'grid size-14 shrink-0 place-items-center rounded-2xl text-white',
          seccion.color,
        )}
      >
        <Icono aria-hidden size={30} />
      </span>
      <span className="flex-1">
        <span className="block text-xl leading-snug font-bold">{seccion.titulo}</span>
        <span className="text-tinta-suave mt-0.5 block text-base leading-snug">
          {seccion.descripcion}
        </span>
      </span>
      <ArrowRight
        aria-hidden
        size={24}
        className="text-realce shrink-0 transition-transform group-hover:translate-x-1"
      />
    </Link>
  )
}
