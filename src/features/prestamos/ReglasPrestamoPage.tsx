import { IndicadorCarga } from '@/components/feedback'
import { Alert } from '@/components/ui/Alert'
import { EncabezadoPagina } from '@/components/ui/EncabezadoPagina'
import { FormularioReglas } from './components/FormularioReglas'
import { useReglasPrestamo } from './useReglasPrestamo'

export function ReglasPrestamoPage() {
  const reglas = useReglasPrestamo()
  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Reglas de préstamo"
        descripcion="Si no marcas nada, se puede prestar sin límite."
      />
      {reglas.isLoading && <IndicadorCarga mensaje="Cargando las reglas…" />}
      {reglas.isError && (
        <Alert>No se pudieron cargar las reglas. Recarga la página.</Alert>
      )}
      {reglas.data && <FormularioReglas reglas={reglas.data} />}
    </div>
  )
}
