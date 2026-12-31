import { BookDown, BookUp, ClipboardList } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { EncabezadoPagina } from '@/components/ui/EncabezadoPagina'
import { Pestanas, type Pestana } from '@/components/ui/Pestanas'
import { DevolverPage } from '@/features/devoluciones'
import { ConsultarCredencial, type PersonaCredencial } from '@/features/personas'
import { irAlPaso } from '@/lib/guiarNavegacion'
import { useEnfocarAlCambiar } from '@/lib/useEnfocarAlCambiar'
import { HistorialPrestamosPage } from './HistorialPrestamosPage'
import { PrestarPage } from './PrestarPage'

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
  const [personaCredencial, setPersonaCredencial] = useState<PersonaCredencial | null>(
    null,
  )
  // Cada "Prestar a esta persona" empieza un préstamo nuevo, aunque sea la misma persona.
  const [atencion, setAtencion] = useState(0)
  const prestamoElegido = searchParams.get('prestamoId') ?? ''
  const tabParam = searchParams.get('tab') as TabPrestamos | null

  // Determinar pestaña activa: URL param -> prop inicial -> 'devolver' (lo más frecuente)
  const tabActiva: TabPrestamos =
    tabParam === 'devolver' || tabParam === 'prestar' || tabParam === 'historial'
      ? tabParam
      : (tabInicial ?? 'devolver')

  const contenidoRef = useEnfocarAlCambiar(`${tabActiva}-${prestamoElegido}-${atencion}`)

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

      <ConsultarCredencial
        onPrestar={(persona) => {
          setPersonaCredencial(persona)
          setAtencion((numero) => numero + 1)
          setSearchParams({ tab: 'prestar' }, { replace: true })
        }}
      />
      {/* Contenido sin encabezado duplicado */}
      <section
        ref={contenidoRef}
        tabIndex={-1}
        className="destino-flujo"
        aria-label="Contenido del mostrador"
      >
        {tabActiva === 'devolver' && <DevolverPage key={prestamoElegido} />}
        {tabActiva === 'prestar' && (
          <PrestarPage
            key={atencion}
            personaInicial={
              personaCredencial
                ? {
                    id: personaCredencial.id,
                    nombreCompleto: `${[personaCredencial.apellidoPaterno, personaCredencial.apellidoMaterno].filter(Boolean).join(' ')}, ${personaCredencial.nombres}`,
                    dni: personaCredencial.dni,
                    tipo: personaCredencial.tipoPersona,
                  }
                : undefined
            }
          />
        )}
        {tabActiva === 'historial' && <HistorialPrestamosPage />}
      </section>
    </div>
  )
}
