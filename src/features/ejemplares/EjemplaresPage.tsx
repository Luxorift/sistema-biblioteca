import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { IndicadorCarga } from '@/components/feedback'
import { Alert } from '@/components/ui/Alert'
import { BotonLimpiarFiltros } from '@/components/ui/BotonLimpiarFiltros'
import { EncabezadoPagina } from '@/components/ui/EncabezadoPagina'
import { Paginacion } from '@/components/ui/Paginacion'
import { Select } from '@/components/ui/Select'
import { SinResultados } from '@/components/ui/SinResultados'
import { Tarjeta } from '@/components/ui/Tarjeta'
import { TarjetaCifra } from '@/components/ui/TarjetaCifra'
import { TextField } from '@/components/ui/TextField'
import { useAtenderEscaneo } from '@/features/lector'
import { coincide } from '@/lib/texto'
import { usePaginas } from '@/lib/usePaginas'
import { EditarEjemplarDialog } from './components/EditarEjemplarDialog'
import { TablaEjemplares } from './components/TablaEjemplares'
import type { EjemplarDetallado } from './types'
import { useEjemplares } from './useEjemplares'

const SIN_ESTANTE = 'sin-estante'

export function EjemplaresPage() {
  const [parametros, setParametros] = useSearchParams()
  const materialIdParam = parametros.get('materialId')
  const codigoParam = parametros.get('codigo')

  const { data: ejemplares = [], isLoading, isError } = useEjemplares()

  const [busqueda, setBusqueda] = useState(codigoParam ?? '')
  const [estadoFiltro, setEstadoFiltro] = useState(parametros.get('estado') ?? '')
  const [ejemplarAEditar, setEjemplarAEditar] = useState<EjemplarDetallado | null>(null)
  const [exitoGuardado, setExitoGuardado] = useState(false)

  useAtenderEscaneo(({ tipo, codigo }) => {
    if (tipo !== 'libro') return false
    setParametros({}, { replace: true })
    setEstadoFiltro('')
    setBusqueda(codigo)
    return true
  })

  // Filtrado de ejemplares
  const filtrados = useMemo(() => {
    return ejemplares.filter((e) => {
      if (materialIdParam && String(e.materialId) !== materialIdParam) {
        return false
      }

      const coincideEstado =
        !estadoFiltro ||
        (estadoFiltro === SIN_ESTANTE ? !e.ubicacionId : e.estado === estadoFiltro)

      return (
        coincideEstado &&
        coincide(
          `${e.codigo} ${e.titulo} ${e.autores.join(' ')} ${e.observaciones ?? ''}`,
          busqueda,
        )
      )
    })
  }, [ejemplares, materialIdParam, estadoFiltro, busqueda])

  const { visibles, pagina, paginas, setPagina } = usePaginas(filtrados)

  // Estadísticas rápidas para el bibliotecario
  const estadisticas = useMemo(() => {
    let disponibles = 0
    let prestados = 0
    let enReparacion = 0
    let perdidos = 0
    let bajas = 0

    for (const e of ejemplares) {
      if (e.estado === 'disponible') disponibles++
      else if (e.estado === 'prestado') prestados++
      else if (e.estado === 'en_reparacion') enReparacion++
      else if (e.estado === 'perdido') perdidos++
      else if (e.estado === 'baja') bajas++
    }

    return {
      total: ejemplares.length,
      disponibles,
      prestados,
      enReparacion,
      perdidosBajas: perdidos + bajas,
    }
  }, [ejemplares])

  const limpiarFiltros = () => {
    setBusqueda('')
    setEstadoFiltro('')
    setParametros({}, { replace: true })
  }

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Mantenimiento de copias físicas"
        descripcion="Control de ejemplares, reparación de libros dañados y registro de bajas o pérdidas."
      />

      {exitoGuardado && (
        <Alert variante="exito">
          El estado y observaciones del ejemplar se actualizaron correctamente.
        </Alert>
      )}

      {isError && (
        <Alert>
          No se pudieron cargar los ejemplares. Revisa tu conexión e intenta de nuevo.
        </Alert>
      )}

      {/* Resumen de inventario físico */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <TarjetaCifra titulo="Total copias" valor={estadisticas.total} />
        <TarjetaCifra
          titulo="Disponibles"
          valor={estadisticas.disponibles}
          tono="exito"
        />
        <TarjetaCifra titulo="Prestadas" valor={estadisticas.prestados} tono="info" />
        <TarjetaCifra
          titulo="En reparación"
          valor={estadisticas.enReparacion}
          tono="aviso"
        />
        <TarjetaCifra
          titulo="Pérdidas y bajas"
          valor={estadisticas.perdidosBajas}
          tono="peligro"
        />
      </section>

      {/* Filtros */}
      <Tarjeta>
        <h2 className="text-2xl font-bold">Buscar copias</h2>
        {materialIdParam && (
          <p className="text-lg">
            Solo ves las copias del material elegido. Pulsa{' '}
            <strong>Limpiar filtros</strong> para ver todas.
          </p>
        )}
        <div className="grid gap-4 md:grid-cols-3">
          <div className="md:col-span-2">
            <TextField
              label="Escanear o buscar código BIB-, título o autor"
              value={busqueda}
              onChange={(evento) => setBusqueda(evento.target.value)}
              placeholder="Ej: BIB-000001, Don Quijote, etc."
            />
          </div>
          <Select
            label="Estado físico"
            value={estadoFiltro}
            onChange={(evento) => setEstadoFiltro(evento.target.value)}
          >
            <option value="">Todos los estados</option>
            <option value="disponible">Disponibles</option>
            <option value="prestado">Prestadas</option>
            <option value="en_reparacion">En reparación</option>
            <option value="perdido">Perdidas</option>
            <option value="baja">De baja</option>
            <option value={SIN_ESTANTE}>Sin estante anotado</option>
          </Select>
        </div>
        <BotonLimpiarFiltros onClick={limpiarFiltros} />
      </Tarjeta>

      {/* Lista de ejemplares */}
      <section className="space-y-4">
        {isLoading && (
          <IndicadorCarga
            mensaje="Cargando copias físicas…"
            subtexto="Consultando inventario de ejemplares, estantes y estados."
          />
        )}

        {!isLoading && filtrados.length === 0 && (
          <SinResultados titulo="No hay copias que coincidan">
            Prueba buscando otro código o cambiando el filtro de estado.
          </SinResultados>
        )}

        {!isLoading && filtrados.length > 0 && (
          <>
            <p className="text-tinta-suave" aria-live="polite">
              {filtrados.length}{' '}
              {filtrados.length === 1 ? 'copia encontrada' : 'copias encontradas'}.
            </p>
            <TablaEjemplares
              ejemplares={visibles}
              onEditar={(ejemplar) => {
                setExitoGuardado(false)
                setEjemplarAEditar(ejemplar)
              }}
            />
            <Paginacion
              pagina={pagina}
              paginas={paginas}
              onCambiar={setPagina}
              etiqueta="Páginas de copias"
            />
          </>
        )}
      </section>

      {/* Diálogo de edición de estado físico */}
      <EditarEjemplarDialog
        key={ejemplarAEditar ? String(ejemplarAEditar.id) : 'cerrado'}
        ejemplar={ejemplarAEditar}
        abierto={Boolean(ejemplarAEditar)}
        onCerrar={() => setEjemplarAEditar(null)}
        onGuardado={() => setExitoGuardado(true)}
      />
    </div>
  )
}
