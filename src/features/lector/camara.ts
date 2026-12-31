const CLAVE_CAMARA = 'camara-lector'

export const camaraGuardada = () => localStorage.getItem(CLAVE_CAMARA)
export const guardarCamara = (id: string) => localStorage.setItem(CLAVE_CAMARA, id)

const MENSAJES: Record<string, string> = {
  NotAllowedError:
    'No hay permiso para usar la cámara. Toca el candado junto a la dirección de la página, permite la cámara y pulsa Reintentar.',
  NotFoundError:
    'No se encontró ninguna cámara. Conecta una y pulsa Reintentar, o escribe el código.',
  NotReadableError:
    'Otro programa está usando la cámara. Ciérralo y pulsa Reintentar, o elige otra cámara.',
  AbortError: 'La cámara se cerró de repente. Pulsa Reintentar.',
}

// OverconstrainedError no hereda de Error en todos los navegadores: basta su nombre.
const nombreDe = (causa: unknown) => (causa as { name?: string } | null)?.name ?? ''

export function mensajeCamara(causa: unknown): string {
  if (!navigator.mediaDevices)
    return 'Este navegador no permite usar la cámara aquí. Abre el sistema con su dirección segura (https).'
  return MENSAJES[nombreDe(causa)] ?? 'No se pudo abrir la cámara. Pulsa Reintentar.'
}

export async function listarCamaras(): Promise<MediaDeviceInfo[]> {
  const equipos = await navigator.mediaDevices.enumerateDevices()
  // Sin permiso, el navegador entrega cámaras sin identificador: no sirven para elegir.
  return equipos.filter((equipo) => equipo.kind === 'videoinput' && equipo.deviceId)
}

function pedirVideo(preferencia: MediaTrackConstraints) {
  return navigator.mediaDevices.getUserMedia({
    audio: false,
    video: { width: { ideal: 1280 }, height: { ideal: 720 }, ...preferencia },
  })
}

// Abre la cámara elegida. Si no hay elección o ya no está conectada, usa la trasera
// del celular o la que tenga el equipo.
export async function abrirCamara(id: string | null): Promise<MediaStream> {
  const cualquiera = { facingMode: { ideal: 'environment' } }
  if (!id) return pedirVideo(cualquiera)
  try {
    return await pedirVideo({ deviceId: { exact: id } })
  } catch (causa) {
    const nombre = nombreDe(causa)
    if (nombre !== 'OverconstrainedError' && nombre !== 'NotFoundError') throw causa
    return pedirVideo(cualquiera)
  }
}

export async function enfocarDeCerca(pista: MediaStreamTrack) {
  // Los tipos de TypeScript aún no incluyen el enfoque de la cámara.
  const capacidades = pista.getCapabilities?.() as { focusMode?: string[] } | undefined
  if (!capacidades?.focusMode?.includes('continuous')) return
  const enfoque = { focusMode: 'continuous' } as MediaTrackConstraintSet
  await pista.applyConstraints({ advanced: [enfoque] }).catch(() => {})
}

// Pitido corto y vibración: confirma la lectura sin mirar la pantalla.
export function avisarLectura() {
  navigator.vibrate?.(80)
  if (!window.AudioContext) return
  const audio = new AudioContext()
  const tono = audio.createOscillator()
  const volumen = audio.createGain()
  tono.frequency.value = 1200
  volumen.gain.value = 0.15
  tono.connect(volumen).connect(audio.destination)
  tono.onended = () => void audio.close()
  tono.start()
  tono.stop(audio.currentTime + 0.12)
}
