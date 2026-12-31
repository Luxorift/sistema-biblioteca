import { WifiOff } from 'lucide-react'
import { useConexion } from '@/lib/sinConexion/useConexion'

export function AvisoSinConexion() {
  if (useConexion()) return null
  return (
    <div
      role="status"
      className="border-b-2 border-amber-500 bg-amber-50 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200 print:hidden"
    >
      <p className="mx-auto flex max-w-5xl items-center gap-3 px-4 py-3 text-lg font-bold">
        <WifiOff aria-hidden size={24} className="shrink-0" />
        <span>
          Sin internet. Puedes buscar libros y ver los préstamos que se guardaron en este
          equipo, pero no prestar, devolver ni cambiar datos hasta que vuelva la conexión.
        </span>
      </p>
    </div>
  )
}
