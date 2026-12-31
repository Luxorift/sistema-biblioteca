import { RotateCw } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { useVersionNueva } from '@/lib/versionNueva'

export function AvisoVersionNueva() {
  if (!useVersionNueva()) return null
  return (
    <div
      role="status"
      className="border-b-2 border-amber-500 bg-amber-50 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200 print:hidden"
    >
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-3 px-4 py-3">
        <p className="flex-1 basis-72 text-lg font-bold">
          El sistema se actualizó. Vuelve a cargar la página para seguir: lo que ya
          guardaste no se pierde.
        </p>
        <Button icono={RotateCw} onClick={() => window.location.reload()}>
          Volver a cargar
        </Button>
      </div>
    </div>
  )
}
