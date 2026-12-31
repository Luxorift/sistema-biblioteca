import { Check } from 'lucide-react'
import { cn } from '@/lib/cn'

interface PasoFlujo {
  titulo: string
  completado: boolean
  habilitado?: boolean
  onIr: () => void
}

interface PasosFlujoProps {
  pasos: PasoFlujo[]
  pasoActual: number
  siguiente: string
}

export function PasosFlujo({ pasos, pasoActual, siguiente }: PasosFlujoProps) {
  return (
    <div className="border-borde shadow-tarjeta space-y-4 rounded-2xl border bg-white p-4">
      <nav aria-label="Pasos del préstamo">
        <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {pasos.map((paso, indice) => {
            const actual = indice === pasoActual
            return (
              <li key={paso.titulo}>
                <button
                  type="button"
                  onClick={paso.onIr}
                  disabled={paso.habilitado === false}
                  aria-current={actual ? 'step' : undefined}
                  className={cn(
                    'flex min-h-16 w-full cursor-pointer items-center gap-3 rounded-xl border-2 px-3 py-2 text-left font-bold transition-colors',
                    'enabled:hover:border-realce disabled:cursor-not-allowed disabled:opacity-60',
                    actual ? 'border-primario bg-suave' : 'border-borde',
                  )}
                >
                  <span
                    aria-hidden
                    className={cn(
                      'grid size-9 shrink-0 place-items-center rounded-full border-2',
                      paso.completado || actual
                        ? 'bg-primario border-transparent text-white'
                        : 'border-borde-campo',
                    )}
                  >
                    {paso.completado ? <Check size={20} strokeWidth={3} /> : indice + 1}
                  </span>
                  <span>
                    <span className="block leading-snug">
                      <span className="sr-only">{`${indice + 1}. ${paso.titulo}`}</span>
                      <span aria-hidden>{paso.titulo}</span>
                    </span>
                    <span className="text-tinta-suave block text-sm font-normal">
                      {paso.completado
                        ? 'Completado · puedes revisarlo'
                        : actual
                          ? 'Paso actual'
                          : 'Pendiente'}
                    </span>
                  </span>
                </button>
              </li>
            )
          })}
        </ol>
      </nav>
      <p role="status" className="text-lg">
        <strong>Siguiente paso:</strong> {siguiente}
      </p>
    </div>
  )
}
