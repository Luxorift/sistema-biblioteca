import { cn } from '@/lib/cn'

export type VarianteBoton = 'primario' | 'secundario' | 'peligro' | 'peligro-suave'

const variantes: Record<VarianteBoton, string> = {
  primario: 'border-transparent bg-primario text-white hover:bg-primario-oscuro',
  secundario: 'border-borde bg-white text-tinta hover:border-tinta-suave hover:bg-papel',
  peligro: 'border-transparent bg-peligro text-white hover:opacity-95',
  'peligro-suave':
    'border-red-300 bg-red-50 text-red-900 hover:border-red-400 hover:bg-red-100 active:bg-red-200 dark:border-red-500 dark:bg-red-950/30 dark:text-red-300 dark:hover:bg-red-950/60',
}

// Lo comparten los botones y los enlaces que se ven como botón: área táctil cómoda
// (mínimo 48 px), alto contraste y microinteracción suave.
export function clasesBoton(variante: VarianteBoton, className?: string) {
  return cn(
    'inline-flex min-h-12 cursor-pointer items-center justify-center gap-2.5 rounded-xl border-2 px-5 py-2.5 text-lg font-bold shadow-xs transition-all duration-150 ease-in-out hover:shadow active:scale-[0.98]',
    'disabled:cursor-not-allowed disabled:opacity-55 disabled:active:scale-100',
    variantes[variante],
    className,
  )
}

export type Tono = 'neutro' | 'exito' | 'peligro' | 'aviso' | 'info' | 'especial'

// Colores de estado, legibles en tema claro y oscuro.
export const clasesTono: Record<Tono, string> = {
  neutro: 'border-borde bg-white text-tinta',
  exito:
    'border-green-600 bg-green-50 text-green-900 dark:border-green-500 dark:bg-green-950/40 dark:text-green-200',
  peligro:
    'border-peligro bg-red-50 text-peligro dark:border-red-500 dark:bg-red-950/30 dark:text-red-300',
  aviso:
    'border-amber-500 bg-amber-50 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200',
  info: 'border-sky-500 bg-sky-50 text-sky-900 dark:bg-sky-950/40 dark:text-sky-200',
  especial:
    'border-purple-400 bg-purple-50 text-purple-900 dark:bg-purple-950/40 dark:text-purple-200',
}
