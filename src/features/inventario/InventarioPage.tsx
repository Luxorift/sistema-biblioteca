import { Check, ClipboardCheck, Flag } from 'lucide-react'
import { useRef, useState } from 'react'
import { IndicadorCarga } from '@/components/feedback'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { EncabezadoPagina } from '@/components/ui/EncabezadoPagina'
import { Tarjeta } from '@/components/ui/Tarjeta'
import { useUbicaciones } from '@/features/catalogos'
import { useEjemplares } from '@/features/ejemplares/useEjemplares'
import { fechaBiblioteca, formatearFecha } from '@/lib/fechas'
import { irAlPaso } from '@/lib/guiarNavegacion'
import { EscanearEstante } from './components/EscanearEstante'
import { ResultadosInventario } from './components/ResultadosInventario'
import {
  useIniciarInventario,
  useTerminarInventario,
  useUltimoInventario,
} from './useInventario'

// Se revisa estante por estante: escanear lo que hay y ver qué falta o está mal puesto.
export function InventarioPage() {
  const resultadosRef = useRef<HTMLElement>(null)
  const inventario = useUltimoInventario()
  const copias = useEjemplares()
  const ubicaciones = useUbicaciones()
  const iniciar = useIniciarInventario()
  const terminar = useTerminarInventario()
  const [ubicacionId, setUbicacionId] = useState<number>()
  const [confirmarFin, setConfirmarFin] = useState(false)

  const actual = inventario.data
  const abierto = Boolean(actual && !actual.cerradoEn)
  const cargando = inventario.isLoading || copias.isLoading || ubicaciones.isLoading
  const fallo = inventario.isError || copias.isError || ubicaciones.isError
  const fecha = (instante: string) => formatearFecha(fechaBiblioteca(instante))

  const finalizar = async () => {
    if (!actual) return
    await terminar.mutateAsync(actual.id).catch(() => {})
    setConfirmarFin(false)
    setUbicacionId(undefined)
    irAlPaso(resultadosRef)
  }

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Inventario"
        descripcion="Escanea los libros de cada estante y mira cuáles faltan o están mal puestos."
      />
      {cargando && <IndicadorCarga mensaje="Preparando el inventario…" />}
      {fallo && (
        <Alert>
          No se pudo cargar el inventario. Revisa tu conexión y recarga la página.
        </Alert>
      )}
      {(iniciar.isError || terminar.isError) && (
        <Alert>
          No se pudo guardar. Revisa tu conexión, o si otra persona ya lo hizo, e intenta
          de nuevo.
        </Alert>
      )}
      {inventario.isSuccess && !abierto && (
        <Tarjeta className="print:hidden">
          <h2 className="text-2xl font-bold">Empezar un inventario</h2>
          <p>
            Puedes hacerlo en varios días y entre varias personas: lo escaneado se guarda
            al momento. Mientras tanto se puede seguir prestando.
          </p>
          <Button
            icono={ClipboardCheck}
            disabled={iniciar.isPending || fallo}
            onClick={() => iniciar.mutate()}
          >
            {iniciar.isPending ? 'Preparando…' : 'Empezar inventario'}
          </Button>
        </Tarjeta>
      )}
      {actual && copias.data && ubicaciones.data && (
        <>
          {abierto && (
            <EscanearEstante
              inventario={actual}
              copias={copias.data}
              ubicaciones={ubicaciones.data}
              ubicacionId={ubicacionId}
              onUbicacion={setUbicacionId}
              onBuscarDeNuevo={async () => (await copias.refetch()).data ?? []}
            />
          )}
          <section
            ref={resultadosRef}
            tabIndex={-1}
            className="destino-flujo space-y-5"
            aria-label="Resultado del inventario"
          >
            <h2 className="text-2xl font-bold">
              {abierto
                ? `2. Resultado del inventario empezado el ${fecha(actual.iniciadoEn)}`
                : `Último inventario, terminado el ${fecha(actual.cerradoEn ?? '')}`}
            </h2>
            <ResultadosInventario
              inventario={actual}
              copias={copias.data}
              ubicaciones={ubicaciones.data}
              ubicacionId={ubicacionId}
            />
          </section>
          {abierto && (
            <Tarjeta className="print:hidden">
              <h2 className="text-2xl font-bold">3. Terminar</h2>
              <p>Cuando hayas revisado todos los estantes, termina el inventario.</p>
              <Button
                icono={Flag}
                variante="secundario"
                onClick={() => setConfirmarFin(true)}
              >
                Terminar inventario
              </Button>
            </Tarjeta>
          )}
        </>
      )}
      <Dialog
        abierto={confirmarFin}
        titulo="Terminar inventario"
        onCerrar={() => setConfirmarFin(false)}
      >
        <div className="space-y-5">
          <p>
            Ya no se podrán escanear más libros en este inventario. El resultado se puede
            seguir viendo hasta que empieces otro, y ninguna copia cambia de estado.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button
              icono={Check}
              disabled={terminar.isPending}
              onClick={() => void finalizar()}
            >
              {terminar.isPending ? 'Guardando…' : 'Sí, terminar'}
            </Button>
            <Button variante="secundario" onClick={() => setConfirmarFin(false)}>
              Seguir escaneando
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  )
}
