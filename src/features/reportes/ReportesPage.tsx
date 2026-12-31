import { Clock, Trophy } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { IndicadorCarga } from '@/components/feedback'
import { Alert } from '@/components/ui/Alert'
import { EncabezadoPagina } from '@/components/ui/EncabezadoPagina'
import { Pestanas } from '@/components/ui/Pestanas'
import { usePrestamosHistoricos } from '@/features/prestamos'
import { useEnfocarAlCambiar } from '@/lib/useEnfocarAlCambiar'
import { ListaMorosos } from './components/ListaMorosos'
import { MasPrestados } from './components/MasPrestados'

const pestanas = [
  { id: 'morosos', titulo: 'Lista de morosos', icono: Clock },
  { id: 'prestados', titulo: 'Los más prestados', icono: Trophy },
]

export function ReportesPage() {
  const [parametros, setParametros] = useSearchParams()
  const tab =
    pestanas.find(({ id }) => id === parametros.get('tab'))?.id ?? pestanas[0].id
  const contenidoRef = useEnfocarAlCambiar(tab)
  const prestamos = usePrestamosHistoricos()

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Morosos y reportes"
        descripcion="Imprime quién debe materiales y mira qué se presta más."
      />
      <Pestanas
        etiqueta="Reportes"
        pestanas={pestanas}
        activa={tab}
        onCambiar={(id) => setParametros({ tab: id }, { replace: true })}
      />
      {prestamos.isLoading && <IndicadorCarga mensaje="Preparando los reportes…" />}
      {prestamos.isError && (
        <Alert>
          No se pudieron cargar los préstamos. Recarga la página e intenta de nuevo.
        </Alert>
      )}
      {prestamos.data && (
        <section ref={contenidoRef} tabIndex={-1} className="destino-flujo">
          {tab === 'morosos' ? (
            <ListaMorosos prestamos={prestamos.data} />
          ) : (
            <MasPrestados prestamos={prestamos.data} />
          )}
        </section>
      )}
    </div>
  )
}
