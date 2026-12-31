import { BookmarkCheck, BookmarkPlus, CalendarX, RotateCcw } from 'lucide-react'
import { useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { IndicadorCarga } from '@/components/feedback'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { EncabezadoPagina } from '@/components/ui/EncabezadoPagina'
import { SinResultados } from '@/components/ui/SinResultados'
import { Tarjeta } from '@/components/ui/Tarjeta'
import type { MaterialEncontrado } from '@/features/buscar-materiales/types'
import { useBuscarMateriales } from '@/features/buscar-materiales/useBuscarMateriales'
import { useAtenderEscaneo } from '@/features/lector'
import { ElegirPersona } from '@/features/personas/components/ElegirPersona'
import { useConsultarCredencial } from '@/features/personas/usePersonas'
import { irAlPaso } from '@/lib/guiarNavegacion'
import { nombrePersona } from '@/lib/nombrePersona'
import { ErrorReserva } from './api'
import { ElegirMaterial } from './components/ElegirMaterial'
import { TarjetaReserva } from './components/TarjetaReserva'
import type { Reserva } from './types'
import { useCancelarReserva, useReservarMaterial, useReservas } from './useReservas'

export function ReservasPage() {
  const mensajeRef = useRef<HTMLElement>(null)
  const [parametros, setParametros] = useSearchParams()
  const reservas = useReservas()
  const materiales = useBuscarMateriales()
  const reservar = useReservarMaterial()
  const cancelar = useCancelarReserva()
  const [codigoPersona, setCodigoPersona] = useState('')
  const [porCancelar, setPorCancelar] = useState<Reserva | null>(null)
  const [mensaje, setMensaje] = useState<{ exito: boolean; texto: string } | null>(null)

  const materialId = Number(parametros.get('materialId'))
  const material = materiales.data?.find(({ id }) => id === materialId) ?? null
  const consultaPersona = useConsultarCredencial(codigoPersona)
  const persona = consultaPersona.data?.persona

  const elegirMaterial = (nuevo: MaterialEncontrado | null) => {
    setMensaje(null)
    setParametros(nuevo ? { materialId: String(nuevo.id) } : {}, { replace: true })
  }
  // Escanear cualquier copia elige su título: la reserva no es de una copia concreta.
  useAtenderEscaneo(({ tipo, codigo }) => {
    if (tipo !== 'libro') return false
    const escaneado = materiales.data?.find(({ copias }) =>
      copias.some((copia) => copia.codigo === codigo),
    )
    if (escaneado) elegirMaterial(escaneado)
    return Boolean(escaneado)
  })

  const avisar = (exito: boolean, texto: string) => {
    setMensaje({ exito, texto })
    irAlPaso(mensajeRef)
  }
  const guardar = async () => {
    if (!material || !persona) return
    try {
      await reservar.mutateAsync({ materialId: material.id, personaId: persona.id })
      avisar(true, `${nombrePersona(persona)} reservó "${material.titulo}".`)
      setCodigoPersona('')
      setParametros({}, { replace: true })
    } catch (error) {
      avisar(
        false,
        error instanceof ErrorReserva
          ? error.message
          : 'No se pudo guardar la reserva. Revisa tu conexión e intenta de nuevo.',
      )
    }
  }
  const confirmarCancelacion = async (reserva: Reserva) => {
    try {
      await cancelar.mutateAsync(reserva.id)
      avisar(true, `Se canceló la reserva de ${nombrePersona(reserva.persona)}.`)
    } catch {
      avisar(false, 'No se pudo cancelar la reserva. Actualizamos la lista: revísala.')
    } finally {
      setPorCancelar(null)
    }
  }

  const pendientes = reservas.data ?? []
  const listas = pendientes.filter(({ lista }) => lista)
  const enEspera = pendientes.filter(({ lista }) => !lista)
  const grupo = (titulo: string, filas: Reserva[]) =>
    filas.length > 0 && (
      <section className="space-y-3" aria-label={titulo}>
        <h2 className="text-2xl font-bold">
          {titulo} ({filas.length})
        </h2>
        <ul className="space-y-3">
          {filas.map((reserva) => (
            <TarjetaReserva key={reserva.id} reserva={reserva}>
              <Button
                icono={CalendarX}
                variante="peligro-suave"
                onClick={() => setPorCancelar(reserva)}
              >
                Cancelar reserva
              </Button>
            </TarjetaReserva>
          ))}
        </ul>
      </section>
    )

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Reservas"
        descripcion="Apunta quién espera un libro prestado y avísale cuando vuelva."
      />
      {mensaje && (
        <section ref={mensajeRef} tabIndex={-1} className="destino-flujo">
          <Alert variante={mensaje.exito ? 'exito' : 'error'}>{mensaje.texto}</Alert>
        </section>
      )}
      <Tarjeta>
        <h2 className="text-2xl font-bold">Nueva reserva</h2>
        {materiales.isLoading && <p role="status">Cargando los materiales…</p>}
        {materiales.isError && (
          <Alert>No se pudieron cargar los materiales. Recarga la página.</Alert>
        )}
        {materiales.data && (
          <ElegirMaterial
            materiales={materiales.data}
            elegido={material}
            onElegir={elegirMaterial}
          />
        )}
        {persona ? (
          <div className="bg-papel flex flex-wrap items-center justify-between gap-3 rounded-xl p-4">
            <p>
              <strong>{nombrePersona(persona)}</strong> · DNI {persona.dni}
            </p>
            <Button
              icono={RotateCcw}
              variante="secundario"
              onClick={() => setCodigoPersona('')}
            >
              Cambiar persona
            </Button>
          </div>
        ) : (
          <ElegirPersona
            onElegir={(codigo) => {
              setMensaje(null)
              setCodigoPersona(codigo)
            }}
          />
        )}
        {codigoPersona && consultaPersona.isError && (
          <Alert>No se pudo consultar a la persona. Revisa tu conexión.</Alert>
        )}
        {codigoPersona && consultaPersona.isSuccess && !persona && (
          <Alert>No existe una persona con ese código. Revisa la credencial.</Alert>
        )}
        <Button
          icono={BookmarkPlus}
          disabled={!material || !persona || reservar.isPending}
          onClick={() => void guardar()}
        >
          {reservar.isPending ? 'Guardando…' : 'Guardar reserva'}
        </Button>
      </Tarjeta>
      {reservas.isLoading && <IndicadorCarga mensaje="Cargando las reservas…" />}
      {reservas.isError && (
        <Alert>No se pudieron cargar las reservas. Recarga la página.</Alert>
      )}
      {reservas.isSuccess && !pendientes.length && (
        <SinResultados icono={BookmarkCheck} titulo="No hay reservas pendientes">
          Cuando alguien pida un libro que está prestado, resérvalo aquí.
        </SinResultados>
      )}
      {grupo('Listas para recoger', listas)}
      {grupo('En espera', enEspera)}
      <Dialog
        abierto={Boolean(porCancelar)}
        titulo="Cancelar reserva"
        onCerrar={() => setPorCancelar(null)}
      >
        {porCancelar && (
          <div className="space-y-5">
            <p>
              <strong>{nombrePersona(porCancelar.persona)}</strong> perderá su turno para{' '}
              <strong>{porCancelar.titulo}</strong>. ¿Continuar?
            </p>
            <div className="flex flex-wrap gap-3">
              <Button
                icono={CalendarX}
                variante="peligro"
                disabled={cancelar.isPending}
                onClick={() => void confirmarCancelacion(porCancelar)}
              >
                Sí, cancelar reserva
              </Button>
              <Button variante="secundario" onClick={() => setPorCancelar(null)}>
                Conservarla
              </Button>
            </div>
          </div>
        )}
      </Dialog>
    </div>
  )
}
