import { createContext, useContext, useEffect, useEffectEvent } from 'react'
import type { CodigoBiblioteca, CodigoEscaneado } from './identificarCodigo'

/** Devuelve true si la pantalla usó el código. */
export type AtenderEscaneo = (codigo: CodigoBiblioteca, yaAtendido: boolean) => boolean

export interface Atendedor {
  atender: AtenderEscaneo
  respaldo: boolean
}

interface Lector {
  /** Todo código leído pasa por aquí, venga de la cámara, del lector o del teclado. */
  recibir: (codigo: CodigoEscaneado) => void
  abrirCamara: () => void
  registrar: (atendedor: Atendedor) => () => void
}

export const LectorContext = createContext<Lector>({
  recibir: () => {},
  abrirCamara: () => {},
  registrar: () => () => {},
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
