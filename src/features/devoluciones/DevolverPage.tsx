import { irAlPaso } from '@/lib/guiarNavegacion'
import { fechaBiblioteca, formatearFecha } from '@/lib/fechas'
import { coincide } from '@/lib/texto'
import { usePaginas } from '@/lib/usePaginas'
import { ArrowLeft } from 'lucide-react'
import { useMemo, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { IndicadorCarga } from '@/components/feedback'
import { DatePicker } from '@/components/ui/DatePicker'
import { Dialog } from '@/components/ui/Dialog'
import { Paginacion } from '@/components/ui/Paginacion'
import { TextField } from '@/components/ui/TextField'
import { RenovarPrestamoDialog } from './components/RenovarPrestamoDialog'
import { ResumenDevolucion } from './components/ResumenDevolucion'
import type { DevolucionConfirmada, PrestamoPendiente } from './types'
import { usePrestamosPendientes, useRegistrarDevolucion } from './useDevoluciones'

interface DevolverPageProps {
  ocultarEncabezado?: boolean
}

export function DevolverPage({ ocultarEncabezado = false }: DevolverPageProps) {
  const resultadoRef = useRef<HTMLElement>(null)
  const mensajesRef = useRef<HTMLElement>(null)
  const busquedaRef = useRef<HTMLElement>(null)
  const [parametros, setParametros] = useSearchParams()
  const prestamoId = parametros.get('prestamoId')
  const hoy = fechaBiblioteca()
  const prestamos = usePrestamosPendientes()
  const registrar = useRegistrarDevolucion()
  const [buscar, setBuscar] = useState('')
  const [desde, setDesde] = useState('')
  const [hasta, setHasta] = useState('')
  const [seleccionado, setSeleccionado] = useState<PrestamoPendiente | null>(null)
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
          coincide(
            `${prestamo.codigo} ${prestamo.titulo} ${prestamo.persona} ${prestamo.dni} ${prestamo.tipoPersona}`,
            buscar,
          ) &&
          (!desde || prestamo.fechaPrestamo >= desde) &&
          (!hasta || prestamo.fechaPrestamo <= hasta),
      ),
    [prestamos.data, buscar, desde, hasta, prestamoId],
  )
  const { visibles, pagina, paginas, setPagina } = usePaginas(filtrados)
  const confirmar = (prestamo: PrestamoPendiente) => {
    setSeleccionado(prestamo)
    setRenovado(null)
    setFecha(hoy)
    setError(null)
  }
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
    <div className="space-y-7">
      {!ocultarEncabezado && (
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Devolver material</h1>
            <p className="text-tinta-suave text-xl">
              Revisa préstamos pendientes y confirma cuando una copia regrese.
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
      {prestamoId && (
        <div className="border-borde rounded-xl border-2 p-4">
          <p>Mostrando el préstamo elegido desde la credencial.</p>
          <Button
            variante="secundario"
            onClick={() => {
              const nuevos = new URLSearchParams(parametros)
              nuevos.delete('prestamoId')
              setParametros(nuevos, { replace: true })
            }}
          >
            Ver todos los préstamos pendientes
          </Button>
        </div>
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
          <section
            ref={busquedaRef}
            tabIndex={-1}
            className="destino-flujo border-borde space-y-4 rounded-2xl border-2 bg-white p-5"
            aria-label="Buscar préstamo para devolver"
          >
            <h2 className="text-2xl font-bold">1. Busca el préstamo</h2>
            <p className="text-tinta-suave">
              Busca por código, material o persona. Después pulsa Registrar devolución y
              confirma la fecha.
            </p>
            <div className="grid gap-4 md:grid-cols-3">
              <TextField
                label="Material, código, persona o DNI"
                value={buscar}
                onChange={(evento) => setBuscar(evento.target.value)}
                placeholder="Por ejemplo: BIB-000001 o Juan"
              />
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
            <Button
              variante="secundario"
              onClick={() => {
                setBuscar('')
                setDesde('')
                setHasta('')
              }}
            >
              Limpiar filtros
            </Button>
          </section>
          <p className="text-tinta-suave">
            {filtrados.length}{' '}
            {filtrados.length === 1 ? 'préstamo pendiente' : 'préstamos pendientes'}.
          </p>
          {filtrados.length ? (
            <div className="border-borde overflow-x-auto rounded-2xl border-2 bg-white">
              <table className="w-full min-w-[1150px] border-collapse text-left">
                <thead className="bg-papel">
                  <tr>
                    <th className="p-4">Código</th>
                    <th className="p-4">Material</th>
                    <th className="p-4">Persona</th>
                    <th className="p-4">DNI</th>
                    <th className="p-4">Préstamo</th>
                    <th className="p-4">Límite</th>
                    <th className="p-4">Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {visibles.map((prestamo) => (
                    <tr key={prestamo.id} className="border-borde border-t-2">
                      <td className="p-4 font-bold">{prestamo.codigo}</td>
                      <td className="p-4">{prestamo.titulo}</td>
                      <td className="p-4">{prestamo.persona}</td>
                      <td className="p-4">{prestamo.dni}</td>
                      <td className="p-4">{formatearFecha(prestamo.fechaPrestamo)}</td>
                      <td className="p-4">
                        {formatearFecha(prestamo.fechaLimite, 'Sin fecha límite')}
                        {prestamo.fechaLimite && prestamo.fechaLimite < hoy && (
                          <strong className="text-peligro block">Atrasado</strong>
                        )}
                      </td>
                      <td className="p-4">
                        <div className="flex flex-wrap gap-2">
                          <Button
                            variante="secundario"
                            onClick={() => confirmar(prestamo)}
                          >
                            Registrar devolución
                          </Button>
                          <Button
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
              </table>
            </div>
          ) : (
            <section className="border-borde rounded-2xl border-2 bg-white p-5">
              <h2 className="text-2xl font-bold">No hay préstamos pendientes</h2>
              <p>No hay copias por devolver con los filtros actuales.</p>
            </section>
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
              <Button onClick={() => void devolver()} disabled={registrar.isPending}>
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
