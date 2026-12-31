import { RotateCcw } from 'lucide-react'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Select } from '@/components/ui/Select'
import { cn } from '@/lib/cn'
import {
  abrirCamara,
  avisarLectura,
  camaraGuardada,
  enfocarDeCerca,
  guardarCamara,
  listarCamaras,
  mensajeCamara,
} from '../camara'
import { descifrarVideo } from '../descifrar'
import {
  identificarCodigo,
  MOTIVO_ISBN,
  type CodigoBiblioteca,
  type CodigoIsbn,
} from '../identificarCodigo'

const ESPERA_ENTRE_LECTURAS_MS = 120
// En modo continuo, una etiqueta que sigue a la vista no cuenta otra vez.
const OLVIDAR_ETIQUETA_MS = 3000

interface CamaraLectorProps {
  onCodigo: (codigo: CodigoBiblioteca | CodigoIsbn) => void
  /** Sin esto, el código de la editorial se ignora: suele verse junto a la etiqueta. */
  aceptaIsbn?: boolean
  /** Sigue leyendo después de cada código, para pasar muchos libros seguidos. */
  continuo?: boolean
}

export function CamaraLector({
  onCodigo,
  aceptaIsbn = false,
  continuo = false,
}: CamaraLectorProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  // "intento" permite volver a abrir la misma cámara después de un error.
  const [pedido, setPedido] = useState({ camara: camaraGuardada(), intento: 0 })
  const [camaras, setCamaras] = useState<MediaDeviceInfo[]>([])
  const [activa, setActiva] = useState<{ id: string; trasera: boolean } | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)

  const entregar = useEffectEvent((codigo: CodigoBiblioteca | CodigoIsbn) => {
    setAviso(null)
    avisarLectura()
    onCodigo(codigo)
  })

  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    const lienzo = document.createElement('canvas')
    let flujo: MediaStream | null = null
    let cerrada = false
    let espera = 0
    const vistas = new Map<string, number>()

    const apagar = () => {
      cerrada = true
      window.clearTimeout(espera)
      flujo?.getTracks().forEach((pista) => pista.stop())
      video.srcObject = null
    }
    const actualizarLista = async () => {
      const lista = await listarCamaras().catch(() => [])
      if (!cerrada) setCamaras(lista)
    }
    const fallar = (causa: unknown) => {
      if (cerrada) return
      apagar()
      setActiva(null)
      setError(mensajeCamara(causa))
    }
    const leer = async () => {
      const leidos = (await descifrarVideo(video, lienzo)).map(identificarCodigo)
      if (cerrada) return
      let utiles = 0
      for (const codigo of leidos) {
        if (codigo.tipo === 'desconocido') continue
        if (codigo.tipo === 'isbn' && !aceptaIsbn) continue
        utiles++
        if (!continuo) {
          apagar()
          entregar(codigo)
          return
        }
        const ultimaVez = vistas.get(codigo.codigo) ?? -Infinity
        vistas.set(codigo.codigo, performance.now())
        if (performance.now() - ultimaVez > OLVIDAR_ETIQUETA_MS) entregar(codigo)
      }
      const [ajeno] = leidos
      if (ajeno && !utiles)
        setAviso(ajeno.tipo === 'desconocido' ? ajeno.motivo : MOTIVO_ISBN)
      espera = window.setTimeout(
        () => void leer().catch(fallar),
        ESPERA_ENTRE_LECTURAS_MS,
      )
    }
    const iniciar = async () => {
      flujo = await abrirCamara(pedido.camara)
      // La ventana pudo cerrarse mientras se pedía el permiso.
      if (cerrada) return apagar()
      const [pista] = flujo.getVideoTracks()
      pista.onended = () => fallar(new DOMException('', 'AbortError'))
      video.srcObject = flujo
      await video.play()
      await actualizarLista()
      if (cerrada) return
      const { deviceId = '', facingMode } = pista.getSettings()
      setActiva({ id: deviceId, trasera: facingMode === 'environment' })
      void enfocarDeCerca(pista)
      await leer()
    }

    if (navigator.mediaDevices) void actualizarLista()
    void iniciar().catch(fallar)
    navigator.mediaDevices?.addEventListener?.('devicechange', actualizarLista)
    return () => {
      navigator.mediaDevices?.removeEventListener?.('devicechange', actualizarLista)
      apagar()
    }
  }, [pedido, aceptaIsbn, continuo])

  const abrir = (camara: string | null) => {
    setError(null)
    setAviso(null)
    setActiva(null)
    setPedido(({ intento }) => ({ camara, intento: intento + 1 }))
  }

  return (
    <div className="space-y-4">
      {error ? (
        <Alert>{error}</Alert>
      ) : (
        <p role="status" className="text-lg">
          {activa
            ? 'Acerca el código de barras o el QR hasta que se vea nítido dentro del marco.'
            : 'Abriendo la cámara… Si el navegador pregunta, elige Permitir.'}
        </p>
      )}
      <div className={cn('relative', error && 'hidden')}>
        <video
          ref={videoRef}
          muted
          playsInline
          aria-label="Imagen de la cámara"
          className={cn(
            'aspect-video max-h-[50dvh] w-full rounded-2xl bg-black object-cover',
            // Frente a la pantalla, verse como en un espejo ayuda a centrar el código.
            activa && !activa.trasera && '-scale-x-100',
          )}
        />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-[12%] inset-y-[22%] rounded-xl border-4 border-white/80"
        />
      </div>
      {aviso && !error && <Alert>{aviso}</Alert>}
      {camaras.length > 0 && (
        <Select
          label="Cámara"
          value={activa?.id ?? pedido.camara ?? ''}
          onChange={(evento) => {
            guardarCamara(evento.target.value)
            abrir(evento.target.value)
          }}
        >
          {!activa && <option value="">Elige una cámara</option>}
          {camaras.map((camara, indice) => (
            <option key={camara.deviceId} value={camara.deviceId}>
              {camara.label || `Cámara ${indice + 1}`}
            </option>
          ))}
        </Select>
      )}
      {error && (
        <Button icono={RotateCcw} onClick={() => abrir(pedido.camara)}>
          Reintentar
        </Button>
      )}
    </div>
  )
}
