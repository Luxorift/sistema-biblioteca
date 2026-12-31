import {
  lazy,
  Suspense,
  useCallback,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { useLocation } from 'react-router-dom'
import { IndicadorCarga } from '@/components/feedback'
import { Alert } from '@/components/ui/Alert'
import { Dialog } from '@/components/ui/Dialog'
import { EntradaCodigo } from './components/EntradaCodigo'
import { ResultadoEscaneo } from './components/ResultadoEscaneo'
import type { CodigoEscaneado } from './identificarCodigo'
import { LectorContext, type Atendedor } from './LectorContext'
import { useLectorTeclado } from './useLectorTeclado'

// El motor de lectura pesa: solo se descarga al abrir la cámara.
const CamaraLector = lazy(async () => ({
  default: (await import('./components/CamaraLector')).CamaraLector,
}))

const TITULOS = {
  persona: 'Credencial escaneada',
  libro: 'Libro escaneado',
  desconocido: 'Código no reconocido',
}

interface Lectura {
  numero: number
  codigo: CodigoEscaneado
  pantalla: string
}

export function LectorProvider({ children }: { children: ReactNode }) {
  const { key: pantalla } = useLocation()
  const atendedores = useRef(new Set<Atendedor>())
  const [camaraAbierta, setCamaraAbierta] = useState(false)
  const [lectura, setLectura] = useState<Lectura | null>(null)
  // Al ir a otra pantalla desde la ficha, la ventana se cierra sola.
  const visible = lectura?.pantalla === pantalla ? lectura : null

  const registrar = useCallback((atendedor: Atendedor) => {
    atendedores.current.add(atendedor)
    return () => void atendedores.current.delete(atendedor)
  }, [])

  const recibir = useCallback(
    (codigo: CodigoEscaneado) => {
      let atendido = false
      if (codigo.tipo !== 'desconocido') {
        const enOrden = [...atendedores.current].sort(
          (a, b) => Number(a.respaldo) - Number(b.respaldo),
        )
        for (const { atender } of enOrden)
          atendido = atender(codigo, atendido) || atendido
      }
      setCamaraAbierta(false)
      setLectura((anterior) =>
        atendido ? null : { numero: (anterior?.numero ?? 0) + 1, codigo, pantalla },
      )
    },
    [pantalla],
  )
  useLectorTeclado(recibir)

  const lector = useMemo(
    () => ({ recibir, registrar, abrirCamara: () => setCamaraAbierta(true) }),
    [recibir, registrar],
  )

  return (
    <LectorContext value={lector}>
      {children}
      <Dialog
        abierto={camaraAbierta}
        titulo="Escanear con la cámara"
        anchoAmplio
        onCerrar={() => setCamaraAbierta(false)}
      >
        <div data-lector className="space-y-5">
          <Suspense fallback={<IndicadorCarga mensaje="Preparando la cámara…" />}>
            <CamaraLector onCodigo={recibir} />
          </Suspense>
          <EntradaCodigo />
        </div>
      </Dialog>
      <Dialog
        abierto={Boolean(visible)}
        titulo={visible ? TITULOS[visible.codigo.tipo] : ''}
        anchoAmplio
        onCerrar={() => setLectura(null)}
      >
        <div data-lector>
          {visible?.codigo.tipo === 'desconocido' ? (
            <Alert>{visible.codigo.motivo}</Alert>
          ) : (
            visible && <ResultadoEscaneo key={visible.numero} codigo={visible.codigo} />
          )}
        </div>
      </Dialog>
    </LectorContext>
  )
}
