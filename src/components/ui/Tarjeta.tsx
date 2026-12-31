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
        'shadow-tarjeta space-y-4 rounded-2xl bg-white p-5 sm:p-6',
        destacada ? 'border-primario border-2' : 'border-borde border',
        className,
      )}
      {...props}
    />
  )
}
