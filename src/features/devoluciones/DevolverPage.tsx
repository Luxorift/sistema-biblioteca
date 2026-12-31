import { BookDown, CalendarPlus, List } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { IndicadorCarga } from '@/components/feedback'
import { Alert } from '@/components/ui/Alert'
import { BotonLimpiarFiltros } from '@/components/ui/BotonLimpiarFiltros'
import { Button } from '@/components/ui/Button'
import { DatePicker } from '@/components/ui/DatePicker'
import { DatoSecundario } from '@/components/ui/DatoSecundario'
import { Dialog } from '@/components/ui/Dialog'
import { Paginacion } from '@/components/ui/Paginacion'
import { Select } from '@/components/ui/Select'
import { SinResultados } from '@/components/ui/SinResultados'
import { Tabla } from '@/components/ui/Tabla'
import { Tarjeta } from '@/components/ui/Tarjeta'
import { TextField } from '@/components/ui/TextField'
import { useAtenderEscaneo } from '@/features/lector'
import { fechaBiblioteca, formatearFecha, sumarDias } from '@/lib/fechas'
import { irAlPaso } from '@/lib/guiarNavegacion'
import { coincide } from '@/lib/texto'
import { usePaginas } from '@/lib/usePaginas'
import { RenovarPrestamoDialog } from './components/RenovarPrestamoDialog'
import { ResumenDevolucion } from './components/ResumenDevolucion'
import type { DevolucionConfirmada, PrestamoPendiente } from './types'
import { usePrestamosPendientes, useRegistrarDevolucion } from './useDevoluciones'

// Los mismos plazos con los que la pantalla Gráficos cuenta los pendientes.
const estaEn: Record<string, (limite: string | null, hoy: string) => boolean> = {
  atrasados: (limite, hoy) => Boolean(limite && limite < hoy),
  'por-vencer': (limite, hoy) =>
    Boolean(limite && limite >= hoy && limite <= sumarDias(hoy, 7)),
  'sin-limite': (limite) => !limite,
}

export function DevolverPage() {
  const resultadoRef = useRef<HTMLElement>(null)
  const mensajesRef = useRef<HTMLElement>(null)
  const busquedaRef = useRef<HTMLElement>(null)
  const [parametros, setParametros] = useSearchParams()
  const prestamoId = parametros.get('prestamoId')
  const hoy = fechaBiblioteca()
  const prestamos = usePrestamosPendientes()
  const registrar = useRegistrarDevolucion()
  const [buscar, setBuscar] = useState('')
  const [mostrar, setMostrar] = useState(parametros.get('mostrar') ?? '')
  const [desde, setDesde] = useState('')
  const [hasta, setHasta] = useState('')
  const [seleccionado, setSeleccionado] = useState<PrestamoPendiente | null>(null)
  const [elegidoAbierto, setElegidoAbierto] = useState(false)
  const [porRenovar, setPorRenovar] = useState<PrestamoPendiente | null>(null)
  const [renovado, setRenovado] = useState<string | null>(null)
  const [fecha, setFecha] = useState(hoy)
  const [error, setError] = useState<string | null>(null)
  const [resumen, setResumen] = useState<DevolucionConfirmada | null>(null)
  const filtrados = useMemo(
    () =>
      (prestamos.data ?? []).filter(
        (prestamo) =>
          (!prestamoId || String(prestamo.id) === prestamoId) &&
          (!estaEn[mostrar] || estaEn[mostrar](prestamo.fechaLimite, hoy)) &&
          coincide(
            `${prestamo.codigo} ${prestamo.titulo} ${prestamo.persona} ${prestamo.dni} ${prestamo.tipoPersona}`,
            buscar,
          ) &&
          (!desde || prestamo.fechaPrestamo >= desde) &&
          (!hasta || prestamo.fechaPrestamo <= hasta),
      ),
    [prestamos.data, buscar, mostrar, desde, hasta, prestamoId, hoy],
  )
  const { visibles, pagina, paginas, setPagina } = usePaginas(filtrados)
  const confirmar = (prestamo: PrestamoPendiente) => {
    setSeleccionado(prestamo)
    setRenovado(null)
    setFecha(hoy)
    setError(null)
  }
  // Quien llega desde la ficha de un libro ya pulsó "Registrar devolución": solo confirma.
  const elegido = prestamoId
    ? prestamos.data?.find(({ id }) => String(id) === prestamoId)
    : undefined
  if (elegido && !elegidoAbierto) {
    setElegidoAbierto(true)
    confirmar(elegido)
  }
  // Escanear un libro prestado abre su devolución; falta confirmarla.
  useAtenderEscaneo(({ tipo, codigo }) => {
    if (tipo !== 'libro') return false
    const prestamo = prestamos.data?.find((fila) => fila.codigo === codigo)
    if (!prestamo) {
      void prestamos.refetch()
      return false
    }
    setResumen(null)
    confirmar(prestamo)
    return true
  })
  const devolver = async () => {
    if (!seleccionado) return
    if (fecha < seleccionado.fechaPrestamo || fecha > hoy) {
      setError('La fecha de devolución debe estar entre la fecha de préstamo y hoy.')
      return
    }
    try {
      setResumen(await registrar.mutateAsync({ prestamo: seleccionado, fecha }))
      setSeleccionado(null)
      setError(null)
      irAlPaso(resultadoRef)
    } catch {
      setError(
        'No se pudo registrar la devolución. Actualiza la página e intenta de nuevo.',
      )
      setSeleccionado(null)
      irAlPaso(mensajesRef)
    }
  }
  if (resumen)
    return (
      <section ref={resultadoRef} tabIndex={-1} className="destino-flujo">
        <ResumenDevolucion
          devolucion={resumen}
          onOtra={() => {
            setResumen(null)
            const nuevos = new URLSearchParams(parametros)
            nuevos.delete('prestamoId')
            setParametros(nuevos, { replace: true })
            irAlPaso(busquedaRef)
          }}
        />
      </section>
    )
  return (
    <div className="space-y-6">
      {prestamoId && (
        <Tarjeta>
          <p>Mostrando el préstamo elegido.</p>
          <Button
            icono={List}
            variante="secundario"
            onClick={() => {
              const nuevos = new URLSearchParams(parametros)
              nuevos.delete('prestamoId')
              setParametros(nuevos, { replace: true })
            }}
          >
            Ver todos los préstamos pendientes
          </Button>
        </Tarjeta>
      )}
      {error && (
        <section ref={mensajesRef} tabIndex={-1} className="destino-flujo">
          <Alert>{error}</Alert>
        </section>
      )}
      {renovado && (
        <section ref={mensajesRef} tabIndex={-1} className="destino-flujo">
          <Alert variante="exito">{renovado}</Alert>
        </section>
      )}
      {prestamos.isLoading && (
        <IndicadorCarga
          mensaje="Cargando préstamos pendientes…"
          subtexto="Buscando libros que se encuentran actualmente prestados."
        />
      )}
      {prestamos.isError && (
        <Alert>
          No se pudieron cargar los préstamos. Recarga la página e intenta de nuevo.
        </Alert>
      )}
      {prestamos.isSuccess && (
        <>
          <Tarjeta
            ref={busquedaRef}
            tabIndex={-1}
            className="destino-flujo"
            aria-label="Buscar préstamo para devolver"
          >
            <h2 className="text-2xl font-bold">1. Busca el préstamo</h2>
            <p className="text-tinta-suave">
              Escanea el libro o busca por código, material o persona. Después pulsa
              Registrar devolución y confirma la fecha.
            </p>
            <div className="grid gap-4 md:grid-cols-2">
              <TextField
                label="Material, código, persona o DNI"
                value={buscar}
                onChange={(evento) => setBuscar(evento.target.value)}
                placeholder="Por ejemplo: BIB-000001 o Juan"
              />
              <Select
                label="Mostrar"
                value={mostrar}
                onChange={(evento) => setMostrar(evento.target.value)}
              >
                <option value="">Todos los pendientes</option>
                <option value="atrasados">Atrasados</option>
                <option value="por-vencer">Vencen en 7 días</option>
                <option value="sin-limite">Sin fecha límite</option>
              </Select>
              <DatePicker
                label="Préstamos desde"
                value={desde}
                onChange={setDesde}
                max={hoy}
              />
              <DatePicker
                label="Préstamos hasta"
                value={hasta}
                onChange={setHasta}
                max={hoy}
              />
            </div>
            <BotonLimpiarFiltros
              onClick={() => {
                setBuscar('')
                setMostrar('')
                setDesde('')
                setHasta('')
              }}
            />
          </Tarjeta>
          <p className="text-tinta-suave">
            {filtrados.length}{' '}
            {filtrados.length === 1 ? 'préstamo pendiente' : 'préstamos pendientes'}.
          </p>
          {filtrados.length ? (
            <Tabla
              columnas={['Código', 'Material', 'Persona', 'Préstamo', 'Límite', 'Acción']}
              anchoMinimo="min-w-[960px]"
              accionesFijas
            >
              <tbody>
                {visibles.map((prestamo) => (
                  <tr key={prestamo.id}>
                    <td className="font-bold">{prestamo.codigo}</td>
                    <td>{prestamo.titulo}</td>
                    <td>
                      {prestamo.persona}
                      <DatoSecundario>DNI {prestamo.dni}</DatoSecundario>
                    </td>
                    <td>{formatearFecha(prestamo.fechaPrestamo)}</td>
                    <td>
                      {formatearFecha(prestamo.fechaLimite, 'Sin fecha límite')}
                      {prestamo.fechaLimite && prestamo.fechaLimite < hoy && (
                        <strong className="text-alerta block">Atrasado</strong>
                      )}
                    </td>
                    <td>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          icono={BookDown}
                          variante="secundario"
                          onClick={() => confirmar(prestamo)}
                        >
                          Registrar devolución
                        </Button>
                        <Button
                          icono={CalendarPlus}
                          variante="secundario"
                          onClick={() => {
                            setError(null)
                            setRenovado(null)
                            setPorRenovar(prestamo)
                          }}
                        >
                          Renovar
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Tabla>
          ) : (
            <SinResultados titulo="No hay préstamos pendientes">
              No hay copias por devolver con los filtros actuales.
            </SinResultados>
          )}
          <Paginacion
            pagina={pagina}
            paginas={paginas}
            onCambiar={setPagina}
            etiqueta="Páginas de préstamos pendientes"
          />
        </>
      )}
      {porRenovar && (
        <RenovarPrestamoDialog
          prestamo={porRenovar}
          onCerrar={() => setPorRenovar(null)}
          onRenovado={(fechaLimite) => {
            setRenovado(
              `Préstamo renovado: ${porRenovar.persona} debe devolver "${porRenovar.titulo}" hasta el ${formatearFecha(fechaLimite)}.`,
            )
            setPorRenovar(null)
            irAlPaso(mensajesRef)
          }}
        />
      )}
      <Dialog
        abierto={Boolean(seleccionado)}
        titulo="Confirmar devolución"
        onCerrar={() => setSeleccionado(null)}
      >
        {seleccionado && (
          <div className="space-y-5">
            <p>
              Vas a marcar como devuelta la copia <strong>{seleccionado.codigo}</strong>{' '}
              de <strong>{seleccionado.titulo}</strong>.
            </p>
            <DatePicker
              label="Fecha de devolución"
              value={fecha}
              onChange={setFecha}
              min={seleccionado.fechaPrestamo}
              max={hoy}
            />
            {error && <Alert>{error}</Alert>}
            <div className="flex flex-wrap gap-3">
              <Button
                icono={BookDown}
                onClick={() => void devolver()}
                disabled={registrar.isPending}
              >
                {registrar.isPending ? 'Guardando…' : 'Sí, registrar devolución'}
              </Button>
              <Button variante="secundario" onClick={() => setSeleccionado(null)}>
                Cancelar
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  )
}
