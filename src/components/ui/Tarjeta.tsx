import type { ComponentProps } from 'react'
import { cn } from '@/lib/cn'

interface TarjetaProps extends ComponentProps<'section'> {
  /** Borde del color principal: resultados y pasos que piden atención. */
  destacada?: boolean
}

export function Tarjeta({ destacada = false, className, ...props }: TarjetaProps) {
  return (
    <section
      className={cn(
        'space-y-4 rounded-2xl border-2 bg-white p-5',
        destacada ? 'border-primario' : 'border-borde',
        className,
      )}
      {...props}
    />
  )
}
