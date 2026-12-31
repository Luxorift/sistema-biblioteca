import { BookDown, BookUp, ClipboardList } from 'lucide-react'
import { useLocation, useSearchParams } from 'react-router-dom'
import { EncabezadoPagina } from '@/components/ui/EncabezadoPagina'
import { Pestanas, type Pestana } from '@/components/ui/Pestanas'
import { DevolverPage } from '@/features/devoluciones'
import { irAlPaso } from '@/lib/guiarNavegacion'
import { useEnfocarAlCambiar } from '@/lib/useEnfocarAlCambiar'
import { AtencionMostrador } from './components/AtencionMostrador'
import { HistorialPrestamosPage } from './HistorialPrestamosPage'
import { PrestarPage } from './PrestarPage'
import type { InicioPrestamo } from './types'

export type TabPrestamos = 'devolver' | 'prestar' | 'historial'

const pestanas: Pestana<TabPrestamos>[] = [
  { id: 'devolver', titulo: 'Devolver material', icono: BookDown },
  { id: 'prestar', titulo: 'Prestar material', icono: BookUp },
  { id: 'historial', titulo: 'Historial y morosos', icono: ClipboardList },
]

interface Props {
  tabInicial?: TabPrestamos
}

export function PrestamosPage({ tabInicial }: Props) {
  const [searchParams, setSearchParams] = useSearchParams()
  // Llega al pulsar "Prestar" en la ficha de lo escaneado; al cambiar de pestaña se descarta.
  const { state } = useLocation()
  const inicio = (state as { inicio?: InicioPrestamo } | null)?.inicio
  const prestamoElegido = searchParams.get('prestamoId') ?? ''
  const tabParam = searchParams.get('tab') as TabPrestamos | null

  // Determinar pestaña activa: URL param -> prop inicial -> 'devolver' (lo más frecuente)
  const tabActiva: TabPrestamos =
    tabParam === 'devolver' || tabParam === 'prestar' || tabParam === 'historial'
      ? tabParam
      : (tabInicial ?? 'devolver')

  const contenidoRef = useEnfocarAlCambiar(
    `${tabActiva}-${prestamoElegido}-${inicio?.id ?? ''}`,
  )

  const cambiarTab = (nuevaTab: TabPrestamos) => {
    setSearchParams({ tab: nuevaTab }, { replace: true })
    if (nuevaTab === tabActiva) irAlPaso(contenidoRef)
  }

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Mostrador de préstamos y devoluciones"
        descripcion="Entrega libros a personas, registra devoluciones y consulta préstamos pendientes o morosos."
      />
      <Pestanas
        etiqueta="Pestañas de préstamos y devoluciones"
        pestanas={pestanas}
        activa={tabActiva}
        onCambiar={cambiarTab}
      />

      <AtencionMostrador />
      <section
        ref={contenidoRef}
        tabIndex={-1}
        className="destino-flujo"
        aria-label="Contenido del mostrador"
      >
        {tabActiva === 'devolver' && <DevolverPage key={prestamoElegido} />}
        {tabActiva === 'prestar' && (
          <PrestarPage
            key={inicio?.id}
            personaInicial={inicio?.persona}
            codigoInicial={inicio?.codigoCopia}
          />
        )}
        {tabActiva === 'historial' && <HistorialPrestamosPage />}
      </section>
    </div>
  )
}
