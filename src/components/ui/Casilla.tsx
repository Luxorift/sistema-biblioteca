import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/lib/cn'

interface CasillaProps extends Omit<ComponentProps<'input'>, 'type'> {
  children: ReactNode
}

// Casilla con su texto: toda la fila se puede tocar para marcarla.
export function Casilla({ children, className, ...props }: CasillaProps) {
  return (
    <label
      className={cn('flex min-h-12 cursor-pointer items-center gap-3 text-lg', className)}
    >
      <input type="checkbox" {...props} />
      <span>{children}</span>
    </label>
  )
}
