import type { LucideIcon } from 'lucide-react'
import { Button } from './Button'

export interface Pestana<Id extends string> {
  id: Id
  titulo: string
  icono?: LucideIcon
  deshabilitada?: boolean
}

interface PestanasProps<Id extends string> {
  etiqueta: string
  pestanas: Pestana<Id>[]
  activa: Id
  onCambiar: (id: Id) => void
}

export function Pestanas<Id extends string>({
  etiqueta,
  pestanas,
  activa,
  onCambiar,
}: PestanasProps<Id>) {
  return (
    <nav
      aria-label={etiqueta}
      className="border-borde shadow-tarjeta flex flex-wrap gap-2 rounded-2xl border bg-white p-2 print:hidden"
    >
      {pestanas.map(({ id, titulo, icono: Icono, deshabilitada }) => (
        <Button
          key={id}
          variante={id === activa ? 'primario' : 'secundario'}
          icono={Icono}
          className="max-sm:w-full max-sm:justify-start max-sm:text-left"
          aria-current={id === activa ? 'page' : undefined}
          disabled={deshabilitada}
          onClick={() => onCambiar(id)}
        >
          {titulo}
        </Button>
      ))}
    </nav>
  )
}
