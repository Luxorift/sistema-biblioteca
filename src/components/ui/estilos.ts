import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/cn'

export type VarianteBoton = 'primario' | 'secundario' | 'peligro' | 'peligro-suave'

/** Dibujo que acompaña al texto de un botón. Nunca lo reemplaza. */
export type Icono = LucideIcon

const variantes: Record<VarianteBoton, string> = {
  primario:
    'border-transparent bg-primario text-white shadow-sm hover:bg-primario-oscuro hover:shadow-md',
  secundario:
    'border-borde-campo bg-white text-tinta shadow-xs hover:border-realce hover:bg-suave',
  peligro: 'border-transparent bg-peligro text-white shadow-sm hover:brightness-90',
  'peligro-suave':
    'border-red-300 bg-red-50 text-red-900 hover:border-red-400 hover:bg-red-100 active:bg-red-200 dark:border-red-500 dark:bg-red-950/30 dark:text-red-300 dark:hover:bg-red-950/60',
}

// Lo comparten los botones y los enlaces que se ven como botón: área táctil cómoda
// (mínimo 48 px), alto contraste y microinteracción suave.
export function clasesBoton(variante: VarianteBoton, className?: string) {
  return cn(
    'inline-flex min-h-12 cursor-pointer items-center justify-center gap-2.5 rounded-xl border-2 px-5 py-2 text-lg leading-snug font-bold transition-all duration-150 ease-in-out active:scale-[0.98] [&_svg]:shrink-0',
    'disabled:cursor-not-allowed disabled:opacity-55 disabled:shadow-none disabled:active:scale-100',
    variantes[variante],
    className,
  )
}

/** Botones de la cabecera: en el celular, la palabra va pequeña debajo del dibujo. */
export const botonCabecera = 'max-md:flex-col max-md:gap-1 max-md:px-3 max-md:text-xs'

/** Campos de texto y listas desplegables: el borde siempre se distingue del fondo. */
export function clasesCampo(conError: boolean, className?: string) {
  return cn(
    'min-h-12 w-full rounded-xl border-2 bg-white px-4 text-lg transition-colors placeholder:text-tinta-suave hover:border-realce disabled:cursor-not-allowed disabled:opacity-60',
    conError ? 'border-peligro' : 'border-borde-campo',
    className,
  )
}

export type Tono = 'neutro' | 'exito' | 'peligro' | 'aviso' | 'info' | 'especial'

// Colores de estado, legibles en tema claro y oscuro.
export const clasesTono: Record<Tono, string> = {
  neutro: 'border-borde bg-white text-tinta',
  exito:
    'border-green-600 bg-green-50 text-green-900 dark:border-green-600 dark:bg-green-950/40 dark:text-green-200',
  peligro:
    'border-peligro bg-red-50 text-red-900 dark:border-red-500 dark:bg-red-950/30 dark:text-red-200',
  aviso:
    'border-amber-500 bg-amber-50 text-amber-900 dark:border-amber-600 dark:bg-amber-950/40 dark:text-amber-200',
  info: 'border-sky-500 bg-sky-50 text-sky-900 dark:border-sky-600 dark:bg-sky-950/40 dark:text-sky-200',
  especial:
    'border-purple-400 bg-purple-50 text-purple-900 dark:border-purple-500 dark:bg-purple-950/40 dark:text-purple-200',
}
