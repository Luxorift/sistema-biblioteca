import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { IndicadorCarga } from '@/components/feedback'
import { Alert } from '@/components/ui/Alert'
import { FormularioReglas } from './components/FormularioReglas'
import { useReglasPrestamo } from './useReglasPrestamo'

export function ReglasPrestamoPage() {
  const reglas = useReglasPrestamo()
  return (
    <div className="mx-auto max-w-2xl space-y-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Reglas de préstamo</h1>
          <p className="text-tinta-suave text-xl">
            Si no marcas nada, se puede prestar sin límite.
          </p>
        </div>
        <Link
          to="/"
          className="border-borde hover:bg-papel inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border-2 bg-white px-5 text-lg font-bold transition-all active:scale-[0.98]"
        >
          <ArrowLeft aria-hidden size={20} />
          Volver al inicio
        </Link>
      </div>
      {reglas.isLoading && <IndicadorCarga mensaje="Cargando las reglas…" />}
      {reglas.isError && (
        <Alert>No se pudieron cargar las reglas. Recarga la página.</Alert>
      )}
      {reglas.data && <FormularioReglas reglas={reglas.data} />}
    </div>
  )
}
