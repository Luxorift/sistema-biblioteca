import { useEffect, useEffectEvent } from 'react'
import { identificarCodigo, type CodigoEscaneado } from './identificarCodigo'

// Un lector de barras USB o Bluetooth escribe como un teclado, pero mucho más rápido
// que una persona: se reconoce por la pausa mínima entre teclas.
const PAUSA_MAXIMA_MS = 100
const ENTER_TARDIO_MS = 500
const LARGO_MINIMO = 8

type CampoTexto = HTMLInputElement | HTMLTextAreaElement

interface Rafaga {
  texto: string
  ultimaTecla: number
  campo: CampoTexto | null
  valorPrevio: string
}

function campoActivo(): CampoTexto | null {
  const activo = document.activeElement
  if (activo instanceof HTMLTextAreaElement) return activo
  const sinTexto = ['checkbox', 'radio', 'button', 'submit', 'file']
  return activo instanceof HTMLInputElement && !sinTexto.includes(activo.type)
    ? activo
    : null
}

// Quita del campo lo que escribió el lector, para no ensuciar un formulario a medias.
function restaurar({ campo, valorPrevio }: Rafaga) {
  if (!campo?.isConnected || campo.value === valorPrevio) return
  const prototipo = Object.getPrototypeOf(campo) as CampoTexto
  Object.getOwnPropertyDescriptor(prototipo, 'value')?.set?.call(campo, valorPrevio)
  campo.dispatchEvent(new Event('input', { bubbles: true }))
}

// Con una confirmación abierta no se cambia de libro ni de persona.
function hayOtraVentana() {
  return [...document.querySelectorAll('dialog[open]')].some(
    (dialogo) => !dialogo.querySelector('[data-lector]'),
  )
}

export function useLectorTeclado(onLeer: (codigo: CodigoEscaneado) => void) {
  const leer = useEffectEvent(onLeer)

  useEffect(() => {
    let rafaga: Rafaga | null = null
    let ultimaLectura = -Infinity
    let espera = 0

    const terminar = (tecla?: KeyboardEvent) => {
      window.clearTimeout(espera)
      if (!rafaga) return
      const leida = rafaga
      const codigo = identificarCodigo(leida.texto)
      const ajeno = codigo.tipo === 'desconocido'
      if (tecla) rafaga = null
      if (ajeno && (!tecla || leida.campo || leida.texto.length < LARGO_MINIMO)) return
      rafaga = null
      ultimaLectura = leida.ultimaTecla
      // Sin esto, el Enter del lector pulsaría el botón que tenga el foco.
      tecla?.preventDefault()
      tecla?.stopPropagation()
      restaurar(leida)
      if (!hayOtraVentana()) leer(codigo)
    }

    const alPulsar = (tecla: KeyboardEvent) => {
      if (tecla.ctrlKey || tecla.altKey || tecla.metaKey || tecla.repeat) {
        rafaga = null
        return
      }
      if (rafaga && tecla.timeStamp - rafaga.ultimaTecla > PAUSA_MAXIMA_MS) rafaga = null
      if (tecla.key === 'Enter' || tecla.key === 'Tab') {
        if (!rafaga && tecla.timeStamp - ultimaLectura < ENTER_TARDIO_MS)
          tecla.preventDefault()
        terminar(tecla)
        return
      }
      if (tecla.key.length !== 1) return
      if (!rafaga) {
        const campo = campoActivo()
        rafaga = { texto: '', ultimaTecla: 0, campo, valorPrevio: campo?.value ?? '' }
      }
      rafaga.texto += tecla.key
      rafaga.ultimaTecla = tecla.timeStamp
      // Algunos lectores no envían Enter al final: basta con que dejen de escribir.
      window.clearTimeout(espera)
      espera = window.setTimeout(terminar, PAUSA_MAXIMA_MS)
    }

    window.addEventListener('keydown', alPulsar, true)
    return () => {
      window.clearTimeout(espera)
      window.removeEventListener('keydown', alPulsar, true)
    }
  }, [])
}
