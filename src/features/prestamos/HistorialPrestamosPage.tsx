import { Ban } from 'lucide-react'
import { useState, useMemo } from 'react'
import { IndicadorCarga } from '@/components/feedback'
import { Alert } from '@/components/ui/Alert'
import { BotonLimpiarFiltros } from '@/components/ui/BotonLimpiarFiltros'
import { Button } from '@/components/ui/Button'
import { DatePicker } from '@/components/ui/DatePicker'
import { Paginacion } from '@/components/ui/Paginacion'
import { Select } from '@/components/ui/Select'
import { SinResultados } from '@/components/ui/SinResultados'
import { Tabla } from '@/components/ui/Tabla'
import { Tarjeta } from '@/components/ui/Tarjeta'
import { TarjetaCifra } from '@/components/ui/TarjetaCifra'
import { TextField } from '@/components/ui/TextField'
import { fechaBiblioteca, formatearFecha } from '@/lib/fechas'
import { coincide } from '@/lib/texto'
import { usePaginas } from '@/lib/usePaginas'
import { AnularPrestamoDialog } from './components/AnularPrestamoDialog'
import { EstadoPrestamoBadge } from './components/EstadoPrestamoBadge'
import type { PrestamoHistorico } from './types'
import { usePrestamosHistoricos } from './useHistorial'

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

export function HistorialPrestamosPage() {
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
    <div className="space-y-6">
      {anulado && (
        <Alert variante="exito">
          El préstamo quedó anulado. Se conserva en el historial con su motivo.
        </Alert>
      )}

      {/* Tarjetas de resumen */}
      <div className="grid gap-4 sm:grid-cols-3">
        <TarjetaCifra titulo="Total de préstamos" valor={totalPrestamos} />
        <TarjetaCifra titulo="Préstamos en curso" valor={totalPendientes} />
        <TarjetaCifra
          titulo="Préstamos atrasados"
          valor={totalAtrasados}
          tono={totalAtrasados > 0 ? 'peligro' : 'neutro'}
        />
      </div>

      {/* Filtros */}
      <Tarjeta>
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
        <BotonLimpiarFiltros onClick={limpiarFiltros} />
      </Tarjeta>

      {/* Contador */}
      <p className="text-tinta-suave">
        {filtrados.length}{' '}
        {filtrados.length === 1 ? 'préstamo encontrado' : 'préstamos encontrados'}.
      </p>

      {/* Tabla o vacío */}
      {filtrados.length === 0 ? (
        <SinResultados titulo="No hay préstamos">
          Prueba con otros filtros o términos de búsqueda.
        </SinResultados>
      ) : (
        <Tabla
          columnas={[
            'Código',
            'Título',
            'Persona',
            'DNI',
            'Tipo',
            'Préstamo',
            'Límite',
            'Devolución',
            'Estado',
            'Días de atraso',
            'Acción',
          ]}
          anchoMinimo="min-w-[1080px]"
        >
          <tbody>
            {visibles.map((p) => (
              <tr
                key={p.id}
                className={sigueAtrasado(p) ? 'bg-red-50 dark:bg-red-950/30' : undefined}
              >
                <td className="font-bold">{p.codigo}</td>
                <td>{p.titulo}</td>
                <td>{p.persona}</td>
                <td>{p.dni}</td>
                <td>{p.tipoPersona}</td>
                <td>{formatearFecha(p.fechaPrestamo)}</td>
                <td>{formatearFecha(p.fechaLimite)}</td>
                <td>{formatearFecha(p.anulado ? null : p.fechaDevolucion)}</td>
                <td>
                  <EstadoPrestamoBadge prestamo={p} />
                </td>
                <td className="font-bold">
                  {p.diasAtraso > 0 ? (
                    <span className="text-alerta">
                      {p.diasAtraso} día{p.diasAtraso !== 1 ? 's' : ''}
                    </span>
                  ) : (
                    '—'
                  )}
                </td>
                <td>
                  {p.anulado ? (
                    <span className="text-tinta-suave">Motivo: {p.motivoAnulacion}</span>
                  ) : (
                    <Button
                      icono={Ban}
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
        </Tabla>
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
