import { BookPlus, Download, UserPlus } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { EncabezadoPagina } from '@/components/ui/EncabezadoPagina'
import { Pestanas } from '@/components/ui/Pestanas'
import { useEnfocarAlCambiar } from '@/lib/useEnfocarAlCambiar'
import { ExportarDatos } from './components/ExportarDatos'
import { ImportarInventario } from './components/ImportarInventario'
import { ImportarPersonas } from './components/ImportarPersonas'

const pestanas = [
  { id: 'importar', titulo: 'Importar inventario', icono: BookPlus },
  { id: 'personas', titulo: 'Importar personas', icono: UserPlus },
  { id: 'exportar', titulo: 'Exportar biblioteca', icono: Download },
]

export function IntercambioDatosPage() {
  const [parametros, setParametros] = useSearchParams()
  const tab =
    pestanas.find(({ id }) => id === parametros.get('tab'))?.id ?? pestanas[0].id
  const referencia = useEnfocarAlCambiar(tab)
  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Importar y exportar Excel"
        descripcion="Carga inventarios o listas de personas y descarga los datos de tu biblioteca."
      />
      <Pestanas
        etiqueta="Importación y exportación"
        pestanas={pestanas}
        activa={tab}
        onCambiar={(id) => setParametros({ tab: id })}
      />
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
