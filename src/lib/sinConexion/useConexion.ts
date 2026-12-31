import { notifyManager, onlineManager, useQueryClient } from '@tanstack/react-query'
import { useCallback, useSyncExternalStore } from 'react'

export function useConexion(): boolean {
  return useSyncExternalStore(
    (avisar) => onlineManager.subscribe(avisar),
    () => onlineManager.isOnline(),
  )
}

/** Verdadero si la pantalla abierta espera datos que no están guardados en este equipo. */
export function useFaltanDatos(): boolean {
  const consultas = useQueryClient().getQueryCache()
  return useSyncExternalStore(
    useCallback(
      // Agrupado: una consulta puede crearse mientras React todavía dibuja la pantalla.
      (avisar) => consultas.subscribe(notifyManager.batchCalls(avisar)),
      [consultas],
    ),
    () =>
      consultas
        .getAll()
        .some(
          (consulta) =>
            consulta.isActive() &&
            consulta.state.data === undefined &&
            consulta.state.fetchStatus === 'paused',
        ),
  )
}
