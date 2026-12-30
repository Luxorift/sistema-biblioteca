import { fechaBiblioteca, formatearFecha } from '@/lib/fechas'
import { coincide } from '@/lib/texto'
import { usePaginas } from '@/lib/usePaginas'
import { ArrowLeft } from 'lucide-react'
import { useState, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { IndicadorCarga } from '@/components/feedback'
import { DatePicker } from '@/components/ui/DatePicker'
import { Paginacion } from '@/components/ui/Paginacion'
import { Select } from '@/components/ui/Select'
import { TextField } from '@/components/ui/TextField'
import { AnularPrestamoDialog } from './components/AnularPrestamoDialog'
import { EstadoPrestamoBadge } from './components/EstadoPrestamoBadge'
import { usePrestamosHistoricos } from './useHistorial'
import type { PrestamoHistorico } from './types'

// Posibles valores del filtro de estado
type FiltroEstado =
  'todos' | 'pendiente' | 'devuelto' | 'devuelto-tarde' | 'atrasado' | 'anulado'

// Moroso es quien todavía tiene la copia; lo devuelto tarde ya no se reclama.
function sigueAtrasado(prestamo: PrestamoHistorico): boolean {
  return prestamo.estaAtrasado && !prestamo.fechaDevolucion
}

function filtrarPrestamos(
  prestamos: PrestamoHistorico[],
  buscar: string,
  desde: string,
  hasta: string,
  estado: FiltroEstado,
): PrestamoHistorico[] {
  return prestamos.filter((p) => {
    if (
      !coincide(`${p.codigo} ${p.titulo} ${p.persona} ${p.dni} ${p.tipoPersona}`, buscar)
    )
      return false
    if (desde && p.fechaPrestamo < desde) return false
    if (hasta && p.fechaPrestamo > hasta) return false
    if (estado !== 'todos' && p.anulado !== (estado === 'anulado')) return false
    if (estado === 'pendiente' && p.fechaDevolucion) return false
    if (estado === 'devuelto' && (!p.fechaDevolucion || p.estaAtrasado)) return false
    if (estado === 'devuelto-tarde' && (!p.fechaDevolucion || !p.estaAtrasado))
      return false
    if (estado === 'atrasado' && !sigueAtrasado(p)) return false
    return true
  })
}

interface HistorialPrestamosPageProps {
  ocultarEncabezado?: boolean
}

export function HistorialPrestamosPage({
  ocultarEncabezado = false,
}: HistorialPrestamosPageProps) {
  const { data, isLoading, isError } = usePrestamosHistoricos()
  const [buscar, setBuscar] = useState('')
  const [desde, setDesde] = useState('')
  const [hasta, setHasta] = useState('')
  const [estado, setEstado] = useState<FiltroEstado>('todos')

  const [porAnular, setPorAnular] = useState<PrestamoHistorico | null>(null)
  const [anulado, setAnulado] = useState(false)

  const hoy = fechaBiblioteca()

  const filtrados = useMemo(
    () => filtrarPrestamos(data ?? [], buscar, desde, hasta, estado),
    [data, buscar, desde, hasta, estado],
  )

  const { visibles, pagina, paginas, setPagina } = usePaginas(filtrados)

  // Totales para el resumen rápido
  const totalPrestamos = useMemo(
    () => (data ?? []).filter((p) => !p.anulado).length,
    [data],
  )
  const totalAtrasados = useMemo(() => (data ?? []).filter(sigueAtrasado).length, [data])
  const totalPendientes = useMemo(
    () => (data ?? []).filter((p) => !p.fechaDevolucion).length,
    [data],
  )

  function limpiarFiltros() {
    setBuscar('')
    setDesde('')
    setHasta('')
    setEstado('todos')
  }

  if (isLoading) {
    return (
      <IndicadorCarga
        mensaje="Cargando historial de préstamos…"
        subtexto="Obteniendo registros de préstamos activos, devueltos y morosos."
      />
    )
  }

  if (isError) {
    return (
      <Alert>
        No se pudo cargar el historial. Recarga la página o vuelve a intentarlo.
      </Alert>
    )
  }

  return (
    <div className="space-y-7">
      {/* Encabezado */}
      {!ocultarEncabezado && (
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Historial de préstamos</h1>
            <p className="text-tinta-suave text-xl">
              Consulta todos los préstamos: en curso, devueltos y atrasados.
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
      )}

      {anulado && (
        <Alert variante="exito">
          El préstamo quedó anulado. Se conserva en el historial con su motivo.
        </Alert>
      )}

      {/* Tarjetas de resumen */}
      <div className="grid gap-4 sm:grid-cols-3">
        <ResumenTarjeta
          titulo="Total de préstamos"
          valor={totalPrestamos}
          clases="bg-white border-borde"
        />
        <ResumenTarjeta
          titulo="Préstamos en curso"
          valor={totalPendientes}
          clases="bg-white border-borde"
        />
        <ResumenTarjeta
          titulo="Préstamos atrasados"
          valor={totalAtrasados}
          clases={
            totalAtrasados > 0
              ? 'bg-red-50 dark:bg-red-950/30 border-peligro'
              : 'bg-white border-borde'
          }
        />
      </div>

      {/* Filtros */}
      <section className="border-borde space-y-4 rounded-2xl border-2 bg-white p-5">
        <h2 className="text-2xl font-bold">Filtros</h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <TextField
            label="Buscar"
            value={buscar}
            onChange={(e) => setBuscar(e.target.value)}
            placeholder="Código, título, persona o DNI…"
          />
          <DatePicker label="Desde" value={desde} onChange={setDesde} max={hoy} />
          <DatePicker label="Hasta" value={hasta} onChange={setHasta} max={hoy} />
          <Select
            label="Estado"
            value={estado}
            onChange={(e) => setEstado(e.target.value as FiltroEstado)}
          >
            <option value="todos">Todos</option>
            <option value="pendiente">En curso</option>
            <option value="devuelto">Devuelto a tiempo</option>
            <option value="devuelto-tarde">Devuelto con atraso</option>
            <option value="atrasado">Atrasado, sin devolver</option>
            <option value="anulado">Anulado</option>
          </Select>
        </div>
        <Button variante="secundario" onClick={limpiarFiltros}>
          Limpiar filtros
        </Button>
      </section>

      {/* Contador */}
      <p className="text-tinta-suave">
        {filtrados.length}{' '}
        {filtrados.length === 1 ? 'préstamo encontrado' : 'préstamos encontrados'}.
      </p>

      {/* Tabla o vacío */}
      {filtrados.length === 0 ? (
        <section className="border-borde rounded-2xl border-2 bg-white p-8 text-center">
          <p className="text-xl font-bold">No hay préstamos</p>
          <p className="text-tinta-suave mt-2">
            Prueba con otros filtros o términos de búsqueda.
          </p>
        </section>
      ) : (
        <div className="border-borde overflow-x-auto rounded-2xl border-2 bg-white">
          <table className="w-full min-w-[1080px] border-collapse text-left">
            <thead className="bg-papel">
              <tr>
                <th className="p-4 text-lg">Código</th>
                <th className="p-4 text-lg">Título</th>
                <th className="p-4 text-lg">Persona</th>
                <th className="p-4 text-lg">DNI</th>
                <th className="p-4 text-lg">Tipo</th>
                <th className="p-4 text-lg">Préstamo</th>
                <th className="p-4 text-lg">Límite</th>
                <th className="p-4 text-lg">Devolución</th>
                <th className="p-4 text-lg">Estado</th>
                <th className="p-4 text-lg">Días de atraso</th>
                <th className="p-4 text-lg">Acción</th>
              </tr>
            </thead>
            <tbody>
              {visibles.map((p) => (
                <tr
                  key={p.id}
                  className={`border-borde border-t-2 ${sigueAtrasado(p) ? 'bg-red-50 dark:bg-red-950/30' : ''}`}
                >
                  <td className="p-4 font-bold">{p.codigo}</td>
                  <td className="p-4">{p.titulo}</td>
                  <td className="p-4">{p.persona}</td>
                  <td className="p-4">{p.dni}</td>
                  <td className="p-4">{p.tipoPersona}</td>
                  <td className="p-4">{formatearFecha(p.fechaPrestamo)}</td>
                  <td className="p-4">{formatearFecha(p.fechaLimite)}</td>
                  <td className="p-4">
                    {formatearFecha(p.anulado ? null : p.fechaDevolucion)}
                  </td>
                  <td className="p-4">
                    <EstadoPrestamoBadge prestamo={p} />
                  </td>
                  <td className="p-4 font-bold">
                    {p.diasAtraso > 0 ? (
                      <span className="text-peligro">
                        {p.diasAtraso} día{p.diasAtraso !== 1 ? 's' : ''}
                      </span>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td className="p-4">
                    {p.anulado ? (
                      <span className="text-tinta-suave">
                        Motivo: {p.motivoAnulacion}
                      </span>
                    ) : (
                      <Button
                        variante="secundario"
                        aria-label={`Anular el préstamo de ${p.codigo} a ${p.persona}`}
                        onClick={() => {
                          setAnulado(false)
                          setPorAnular(p)
                        }}
                      >
                        Anular
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Paginacion
        pagina={pagina}
        paginas={paginas}
        onCambiar={setPagina}
        etiqueta="Páginas del historial"
      />
      {porAnular && (
        <AnularPrestamoDialog
          prestamo={porAnular}
          onCerrar={() => setPorAnular(null)}
          onAnulado={() => {
            setPorAnular(null)
            setAnulado(true)
          }}
        />
      )}
    </div>
  )
}

// Tarjeta de estadística pequeña
function ResumenTarjeta({
  titulo,
  valor,
  clases,
}: {
  titulo: string
  valor: number
  clases: string
}) {
  return (
    <div className={`rounded-2xl border-2 p-5 ${clases}`}>
      <p className="text-tinta-suave text-lg">{titulo}</p>
      <p className="text-4xl font-bold">{valor}</p>
    </div>
  )
}
