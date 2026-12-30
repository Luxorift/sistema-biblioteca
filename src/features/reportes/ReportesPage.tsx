import { ArrowLeft } from 'lucide-react'
import { Link, useSearchParams } from 'react-router-dom'
import { IndicadorCarga } from '@/components/feedback'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { usePrestamosHistoricos } from '@/features/prestamos'
import { useEnfocarAlCambiar } from '@/lib/useEnfocarAlCambiar'
import { ListaMorosos } from './components/ListaMorosos'
import { MasPrestados } from './components/MasPrestados'

const pestanas = [
  { id: 'morosos', titulo: 'Lista de morosos' },
  { id: 'prestados', titulo: 'Los más prestados' },
]

export function ReportesPage() {
  const [parametros, setParametros] = useSearchParams()
  const tab =
    pestanas.find(({ id }) => id === parametros.get('tab'))?.id ?? pestanas[0].id
  const contenidoRef = useEnfocarAlCambiar(tab)
  const prestamos = usePrestamosHistoricos()

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-3xl font-bold">Morosos y reportes</h1>
          <p className="text-tinta-suave text-xl">
            Imprime quién debe materiales y mira qué se presta más.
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
      <nav className="flex flex-wrap gap-3" aria-label="Reportes">
        {pestanas.map(({ id, titulo }) => (
          <Button
            key={id}
            variante={tab === id ? 'primario' : 'secundario'}
            aria-current={tab === id ? 'page' : undefined}
            onClick={() => setParametros({ tab: id }, { replace: true })}
          >
            {titulo}
          </Button>
        ))}
      </nav>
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
