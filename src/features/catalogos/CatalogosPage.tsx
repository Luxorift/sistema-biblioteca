import { Plus } from 'lucide-react'
import { useState } from 'react'
import { IndicadorCarga } from '@/components/feedback'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { ConfirmarEliminacion } from '@/components/ui/ConfirmarEliminacion'
import { EncabezadoPagina } from '@/components/ui/EncabezadoPagina'
import { Pestanas } from '@/components/ui/Pestanas'
import { Tarjeta } from '@/components/ui/Tarjeta'
import { CrearEditarCatalogoDialog } from './components/CrearEditarCatalogoDialog'
import { CrearEditarUbicacionDialog } from './components/CrearEditarUbicacionDialog'
import { TablaCatalogoSimple } from './components/TablaCatalogoSimple'
import { TablaUbicaciones } from './components/TablaUbicaciones'
import {
  CATALOGOS_DISPONIBLES,
  type CatalogoSeccion,
  type OpcionCatalogo,
  type TipoCatalogoSimple,
  type Ubicacion,
} from './types'
import {
  useCatalogoSimple,
  useEliminarCatalogoSimple,
  useEliminarUbicacion,
  useUbicaciones,
} from './useCatalogos'

export function CatalogosPage() {
  const [seccionActiva, setSeccionActiva] = useState<CatalogoSeccion>('tipos_material')
  const [mensajeExito, setMensajeExito] = useState<string | null>(null)

  // Modales de creación/edición
  const [modalSimpleAbierto, setModalSimpleAbierto] = useState(false)
  const [elementoParaEditar, setElementoParaEditar] = useState<OpcionCatalogo | null>(
    null,
  )

  const [modalUbicacionAbierto, setModalUbicacionAbierto] = useState(false)
  const [ubicacionParaEditar, setUbicacionParaEditar] = useState<Ubicacion | null>(null)

  // Modal de eliminación
  const [elementoParaEliminar, setElementoParaEliminar] = useState<{
    tipo: 'simple' | 'ubicacion'
    id: number
    nombre: string
  } | null>(null)
  const [errorEliminar, setErrorEliminar] = useState<string | null>(null)

  const metaActual =
    CATALOGOS_DISPONIBLES.find((c) => c.id === seccionActiva) ?? CATALOGOS_DISPONIBLES[0]

  // Consultas de datos según el tipo
  const consultaSimple = useCatalogoSimple(
    seccionActiva !== 'ubicaciones'
      ? (seccionActiva as TipoCatalogoSimple)
      : 'tipos_material',
  )
  const consultaUbicaciones = useUbicaciones()

  // Mutaciones de eliminación
  const eliminarSimpleMutation = useEliminarCatalogoSimple(
    seccionActiva !== 'ubicaciones'
      ? (seccionActiva as TipoCatalogoSimple)
      : 'tipos_material',
  )
  const eliminarUbicacionMutation = useEliminarUbicacion()

  const mostrarExito = (texto: string) => {
    setMensajeExito(texto)
    setTimeout(() => setMensajeExito(null), 5000)
  }

  const abrirCreacion = () => {
    if (seccionActiva === 'ubicaciones') {
      setUbicacionParaEditar(null)
      setModalUbicacionAbierto(true)
    } else {
      setElementoParaEditar(null)
      setModalSimpleAbierto(true)
    }
  }

  const abrirEdicionSimple = (item: OpcionCatalogo) => {
    setElementoParaEditar(item)
    setModalSimpleAbierto(true)
  }

  const abrirEdicionUbicacion = (item: Ubicacion) => {
    setUbicacionParaEditar(item)
    setModalUbicacionAbierto(true)
  }

  const abrirConfirmarEliminarSimple = (item: OpcionCatalogo) => {
    setErrorEliminar(null)
    setElementoParaEliminar({
      tipo: 'simple',
      id: item.id,
      nombre: item.nombre,
    })
  }

  const abrirConfirmarEliminarUbicacion = (item: Ubicacion) => {
    setErrorEliminar(null)
    setElementoParaEliminar({
      tipo: 'ubicacion',
      id: item.id,
      nombre: `Estante ${item.estante}, Nivel ${item.nivel}`,
    })
  }

  const ejecutarEliminacion = async () => {
    if (!elementoParaEliminar) return
    setErrorEliminar(null)
    try {
      if (elementoParaEliminar.tipo === 'ubicacion') {
        await eliminarUbicacionMutation.mutateAsync(elementoParaEliminar.id)
        mostrarExito('La ubicación fue eliminada exitosamente.')
      } else {
        await eliminarSimpleMutation.mutateAsync(elementoParaEliminar.id)
        mostrarExito(`Se eliminó "${elementoParaEliminar.nombre}" del catálogo.`)
      }
      setElementoParaEliminar(null)
    } catch (err) {
      setErrorEliminar(
        err instanceof Error ? err.message : 'Error al eliminar el registro.',
      )
    }
  }

  const estaCargando =
    seccionActiva === 'ubicaciones'
      ? consultaUbicaciones.isLoading
      : consultaSimple.isLoading

  const tieneError =
    seccionActiva === 'ubicaciones' ? consultaUbicaciones.isError : consultaSimple.isError

  const errorMensaje =
    seccionActiva === 'ubicaciones'
      ? consultaUbicaciones.error?.message
      : consultaSimple.error?.message

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Catálogos de la biblioteca"
        descripcion="Gestiona los tipos de libros, categorías temáticas, editoriales, autores y estantes."
      >
        <Button onClick={abrirCreacion}>
          <Plus aria-hidden size={20} />
          Agregar nuevo {metaActual.singular}
        </Button>
      </EncabezadoPagina>

      {mensajeExito && <Alert variante="exito">{mensajeExito}</Alert>}

      {/* Pestañas de selección de catálogo */}
      <Pestanas
        etiqueta="Selección de catálogo"
        pestanas={CATALOGOS_DISPONIBLES}
        activa={seccionActiva}
        onCambiar={(seccion) => {
          setSeccionActiva(seccion)
          setErrorEliminar(null)
        }}
      />

      {/* Descripción del catálogo activo */}
      <Tarjeta>
        <div>
          <h2 className="text-2xl font-bold">{metaActual.titulo}</h2>
          <p className="text-tinta-suave mt-1 text-lg">{metaActual.descripcion}</p>
        </div>

        {tieneError && (
          <Alert>
            {errorMensaje ||
              'No se pudieron cargar los datos del catálogo. Recarga la página.'}
          </Alert>
        )}

        {estaCargando ? (
          <IndicadorCarga
            mensaje={`Cargando ${metaActual.titulo.toLowerCase()}…`}
            subtexto="Preparando los elementos del catálogo escolar."
          />
        ) : seccionActiva === 'ubicaciones' ? (
          <TablaUbicaciones
            ubicaciones={consultaUbicaciones.data ?? []}
            onEditar={abrirEdicionUbicacion}
            onEliminar={abrirConfirmarEliminarUbicacion}
          />
        ) : (
          <TablaCatalogoSimple
            elementos={consultaSimple.data ?? []}
            meta={metaActual}
            onEditar={abrirEdicionSimple}
            onEliminar={abrirConfirmarEliminarSimple}
          />
        )}
      </Tarjeta>

      {/* Diálogos modales */}
      {seccionActiva !== 'ubicaciones' && (
        <CrearEditarCatalogoDialog
          abierto={modalSimpleAbierto}
          onCerrar={() => setModalSimpleAbierto(false)}
          meta={metaActual}
          elementoParaEditar={elementoParaEditar}
          onExito={mostrarExito}
        />
      )}

      <CrearEditarUbicacionDialog
        abierto={modalUbicacionAbierto}
        onCerrar={() => setModalUbicacionAbierto(false)}
        ubicacionParaEditar={ubicacionParaEditar}
        onExito={mostrarExito}
      />

      <ConfirmarEliminacion
        abierto={Boolean(elementoParaEliminar)}
        titulo={`Eliminar ${metaActual.singular}`}
        error={errorEliminar}
        eliminando={
          elementoParaEliminar?.tipo === 'ubicacion'
            ? eliminarUbicacionMutation.isPending
            : eliminarSimpleMutation.isPending
        }
        onConfirmar={() => void ejecutarEliminacion()}
        onCerrar={() => {
          setElementoParaEliminar(null)
          setErrorEliminar(null)
        }}
      >
        Vas a eliminar <strong>{elementoParaEliminar?.nombre}</strong> del catálogo. Si
        algún libro o persona lo usa, el sistema no dejará eliminarlo.
      </ConfirmarEliminacion>
    </div>
  )
}
