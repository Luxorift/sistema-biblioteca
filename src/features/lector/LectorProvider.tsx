import { BookPlus } from 'lucide-react'
import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { Alert } from '@/components/ui/Alert'
import { BotonEnlace } from '@/components/ui/BotonEnlace'
import { Dialog } from '@/components/ui/Dialog'
import { CamaraDiferida } from './components/CamaraDiferida'
import { EntradaCodigo } from './components/EntradaCodigo'
import { ResultadoEscaneo } from './components/ResultadoEscaneo'
import { MOTIVO_ISBN, type CodigoEscaneado } from './identificarCodigo'
import { LectorContext, type Atendedor, type AtenderIsbn } from './LectorContext'
import { useLectorTeclado } from './useLectorTeclado'

const TITULOS = {
  persona: 'Credencial escaneada',
  libro: 'Libro escaneado',
  isbn: 'Código de la editorial',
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
  const atendedoresIsbn = useRef(new Set<AtenderIsbn>())
  const [camara, setCamara] = useState({ abierta: false, aceptaIsbn: false })
  const [lectura, setLectura] = useState<Lectura | null>(null)
  // Al ir a otra pantalla desde la ficha, la ventana se cierra sola.
  const visible = lectura?.pantalla === pantalla ? lectura : null

  const registrar = useCallback((atendedor: Atendedor) => {
    atendedores.current.add(atendedor)
    return () => void atendedores.current.delete(atendedor)
  }, [])

  const registrarIsbn = useCallback((atender: AtenderIsbn) => {
    atendedoresIsbn.current.add(atender)
    return () => void atendedoresIsbn.current.delete(atender)
  }, [])

  const recibir = useCallback(
    (codigo: CodigoEscaneado) => {
      let atendido = false
      if (codigo.tipo === 'isbn') {
        atendido = atendedoresIsbn.current.size > 0
        atendedoresIsbn.current.forEach((atender) => atender(codigo.codigo))
      } else if (codigo.tipo !== 'desconocido') {
        const enOrden = [...atendedores.current].sort(
          (a, b) => Number(a.respaldo) - Number(b.respaldo),
        )
        for (const { atender } of enOrden)
          atendido = atender(codigo, atendido) || atendido
      }
      setCamara({ abierta: false, aceptaIsbn: false })
      setLectura((anterior) =>
        atendido ? null : { numero: (anterior?.numero ?? 0) + 1, codigo, pantalla },
      )
    },
    [pantalla],
  )
  useLectorTeclado(recibir)

  const lector = useMemo(
    () => ({
      recibir,
      registrar,
      registrarIsbn,
      abrirCamara: () =>
        setCamara({ abierta: true, aceptaIsbn: atendedoresIsbn.current.size > 0 }),
    }),
    [recibir, registrar, registrarIsbn],
  )

  return (
    <LectorContext value={lector}>
      {children}
      <Dialog
        abierto={camara.abierta}
        titulo="Escanear con la cámara"
        anchoAmplio
        onCerrar={() => setCamara({ abierta: false, aceptaIsbn: false })}
      >
        <div data-lector className="space-y-5">
          <CamaraDiferida onCodigo={recibir} aceptaIsbn={camara.aceptaIsbn} />
          <EntradaCodigo />
        </div>
      </Dialog>
      <Dialog
        abierto={Boolean(visible)}
        titulo={visible ? TITULOS[visible.codigo.tipo] : ''}
        anchoAmplio
        onCerrar={() => setLectura(null)}
      >
        <div data-lector>{visible && <ContenidoLectura {...visible} />}</div>
      </Dialog>
    </LectorContext>
  )
}

function ContenidoLectura({ numero, codigo }: Lectura) {
  if (codigo.tipo === 'desconocido') return <Alert>{codigo.motivo}</Alert>
  if (codigo.tipo === 'isbn')
    return (
      <div className="space-y-4">
        <p>{MOTIVO_ISBN}</p>
        <BotonEnlace
          icono={BookPlus}
          to={`/materiales?tab=agregar&isbn=${codigo.codigo}`}
        >
          Registrar este libro o agregar copias
        </BotonEnlace>
      </div>
    )
  return <ResultadoEscaneo key={numero} codigo={codigo} />
}
