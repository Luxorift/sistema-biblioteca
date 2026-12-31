import { IndicadorCarga } from '@/components/feedback'
import { Alert } from '@/components/ui/Alert'
import { EncabezadoPagina } from '@/components/ui/EncabezadoPagina'
import { ConsultaPublica } from './components/ConsultaPublica'
import { FormularioReglas } from './components/FormularioReglas'
import { useAjustes } from './useReglasPrestamo'

export function ReglasPrestamoPage() {
  const ajustes = useAjustes()
  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Reglas de préstamo y consulta"
        descripcion="Decide cuánto se presta y si los alumnos pueden buscar libros sin cuenta."
      />
      {ajustes.isLoading && <IndicadorCarga mensaje="Cargando las reglas…" />}
      {ajustes.isError && (
        <Alert>No se pudieron cargar las reglas. Recarga la página.</Alert>
      )}
      {ajustes.data && (
        <>
          <FormularioReglas reglas={ajustes.data.reglas} />
          <ConsultaPublica activa={ajustes.data.consultaPublica} />
        </>
      )}
    </div>
  )
}
