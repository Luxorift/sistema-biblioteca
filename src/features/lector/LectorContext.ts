import { createContext, useContext, useEffect, useEffectEvent } from 'react'
import type { CodigoBiblioteca, CodigoEscaneado } from './identificarCodigo'

/** Devuelve true si la pantalla usó el código. */
export type AtenderEscaneo = (codigo: CodigoBiblioteca, yaAtendido: boolean) => boolean

export type AtenderIsbn = (isbn: string) => void

export interface Atendedor {
  atender: AtenderEscaneo
  respaldo: boolean
}

interface Lector {
  /** Todo código leído pasa por aquí, venga de la cámara, del lector o del teclado. */
  recibir: (codigo: CodigoEscaneado) => void
  abrirCamara: () => void
  registrar: (atendedor: Atendedor) => () => void
  registrarIsbn: (atender: AtenderIsbn) => () => void
}

export const LectorContext = createContext<Lector>({
  recibir: () => {},
  abrirCamara: () => {},
  registrar: () => () => {},
  registrarIsbn: () => () => {},
})

export function useLector() {
  return useContext(LectorContext)
}

// Una pantalla decide qué hacer con lo que se escanea mientras está abierta. Si ninguna
// lo usa, se muestra la ficha en una ventana. Las de respaldo se consultan al final.
export function useAtenderEscaneo(manejador: AtenderEscaneo, respaldo = false) {
  const { registrar } = useLector()
  const atender = useEffectEvent(manejador)
  useEffect(
    () =>
      registrar({
        atender: (codigo, yaAtendido) => atender(codigo, yaAtendido),
        respaldo,
      }),
    [registrar, respaldo],
  )
}

// Solo las pantallas de libros usan el código de la editorial. En las demás se explica
// que hay que escanear la etiqueta de la biblioteca.
export function useAtenderIsbn(manejador: AtenderIsbn) {
  const { registrarIsbn } = useLector()
  const atender = useEffectEvent(manejador)
  useEffect(() => registrarIsbn((isbn) => atender(isbn)), [registrarIsbn])
}
