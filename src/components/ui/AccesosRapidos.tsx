import type { ReactNode } from 'react'

interface AccesosRapidosProps {
  titulo: string
  /** Botones: uno por cada función relacionada con la pantalla. */
  children: ReactNode
}

// Otras funciones de la sección, a la vista y con aspecto de botón.
export function AccesosRapidos({ titulo, children }: AccesosRapidosProps) {
  return (
    <section className="space-y-3 print:hidden" aria-label={titulo}>
      <p className="text-tinta-suave text-lg font-bold">{titulo}</p>
      <div className="grid gap-3 sm:grid-cols-2 [&>a]:justify-start [&>a]:text-left">
        {children}
      </div>
    </section>
  )
}
