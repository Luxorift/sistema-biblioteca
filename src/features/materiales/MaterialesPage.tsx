import { BookPlus, FileSpreadsheet, Search } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { EncabezadoPagina } from '@/components/ui/EncabezadoPagina'
import { BotonEnlace } from '@/components/ui/BotonEnlace'
import { Pestanas, type Pestana } from '@/components/ui/Pestanas'
import { BuscarMaterialPage } from '@/features/buscar-materiales'
import { irAlPaso } from '@/lib/guiarNavegacion'
import { useEnfocarAlCambiar } from '@/lib/useEnfocarAlCambiar'
import { AgregarMaterialPage } from './AgregarMaterialPage'

type TabMateriales = 'buscar' | 'agregar'

const pestanas: Pestana<TabMateriales>[] = [
  { id: 'buscar', titulo: 'Buscar y consultar inventario', icono: Search },
  { id: 'agregar', titulo: 'Registrar libro nuevo', icono: BookPlus },
]

interface Props {
  tabInicial?: TabMateriales
}

export function MaterialesPage({ tabInicial }: Props) {
  const [searchParams, setSearchParams] = useSearchParams()
  const tabParam = searchParams.get('tab')

  // Determinar la pestaña activa: url param -> prop inicial -> 'buscar'
  const tabActiva: TabMateriales =
    tabParam === 'agregar' || tabParam === 'buscar' ? tabParam : (tabInicial ?? 'buscar')

  const contenidoRef = useEnfocarAlCambiar(tabActiva)

  const cambiarTab = (nuevaTab: TabMateriales) => {
    setSearchParams({ tab: nuevaTab }, { replace: true })
    if (nuevaTab === tabActiva) irAlPaso(contenidoRef)
  }

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Materiales y libros"
        descripcion="Catálogo general: busca libros en el inventario o registra obras nuevas."
      >
        <BotonEnlace icono={FileSpreadsheet} to="/datos">
          Importar o exportar Excel
        </BotonEnlace>
      </EncabezadoPagina>
      <Pestanas
        etiqueta="Pestañas de gestión de materiales"
        pestanas={pestanas}
        activa={tabActiva}
        onCambiar={cambiarTab}
      />

      <section
        ref={contenidoRef}
        tabIndex={-1}
        className="destino-flujo"
        aria-label="Contenido de materiales"
      >
        {tabActiva === 'buscar' ? <BuscarMaterialPage /> : <AgregarMaterialPage />}
      </section>
    </div>
  )
}
