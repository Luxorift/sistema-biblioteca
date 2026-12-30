import { Link, useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/Button'
import { useEnfocarAlCambiar } from '@/lib/useEnfocarAlCambiar'
import { ImportarInventario } from './components/ImportarInventario'
import { ImportarPersonas } from './components/ImportarPersonas'
import { ExportarDatos } from './components/ExportarDatos'

const pestanas = [
  { id: 'importar', titulo: 'Importar inventario' },
  { id: 'personas', titulo: 'Importar personas' },
  { id: 'exportar', titulo: 'Exportar biblioteca' },
]

export function IntercambioDatosPage() {
  const [parametros, setParametros] = useSearchParams()
  const tab =
    pestanas.find(({ id }) => id === parametros.get('tab'))?.id ?? pestanas[0].id
  const referencia = useEnfocarAlCambiar(tab)
  return (
    <div className="space-y-6">
      <header className="space-y-3">
        <h1 className="text-3xl font-bold">Importar y exportar Excel</h1>
        <p className="text-tinta-suave text-xl">
          Carga inventarios o listas de personas y descarga los datos de tu biblioteca.
        </p>
        <Link className="text-primario font-bold underline" to="/">
          Volver al inicio
        </Link>
      </header>
      <nav className="flex flex-wrap gap-3" aria-label="Importación y exportación">
        {pestanas.map(({ id, titulo }) => (
          <Button
            key={id}
            variante={tab === id ? 'primario' : 'secundario'}
            aria-current={tab === id ? 'page' : undefined}
            onClick={() => setParametros({ tab: id })}
          >
            {titulo}
          </Button>
        ))}
      </nav>
      <section ref={referencia} tabIndex={-1} className="destino-flujo">
        <div hidden={tab !== 'importar'}>
          <ImportarInventario />
        </div>
        <div hidden={tab !== 'personas'}>
          <ImportarPersonas />
        </div>
        <div hidden={tab !== 'exportar'}>
          <ExportarDatos />
        </div>
      </section>
    </div>
  )
}
