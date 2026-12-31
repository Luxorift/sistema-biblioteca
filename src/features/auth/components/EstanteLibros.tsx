import { cn } from '@/lib/cn'

// Lomos de distinto alto y color, los mismos colores que llevan las secciones.
const lomos = [
  'h-24 w-9 bg-lomo-azul',
  'h-32 w-7 bg-lomo-vino',
  'h-28 w-11 bg-lomo-ocre',
  'h-36 w-8 bg-lomo-morado',
  'h-24 w-10 bg-lomo-crema',
  'h-32 w-9 bg-lomo-azul',
  'h-28 w-7 bg-lomo-ocre',
  'h-36 w-11 bg-lomo-vino',
  'h-24 w-8 bg-lomo-crema',
  'h-32 w-10 bg-lomo-morado',
]

export function EstanteLibros() {
  return (
    <div aria-hidden className="border-b-8 border-black/25 max-lg:hidden">
      <div className="flex items-end gap-1">
        {lomos.map((lomo, indice) => (
          <span
            key={indice}
            className={cn('flex flex-col justify-between rounded-t-sm py-3', lomo)}
          >
            <span className="h-1 bg-white/35" />
            <span className="h-1 bg-white/35" />
          </span>
        ))}
      </div>
    </div>
  )
}
