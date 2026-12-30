import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { obtenerPrestamosPendientes, registrarDevolucion, renovarPrestamo } from './api'
import type { PrestamoPendiente } from './types'

export function usePrestamosPendientes() {
  return useQuery({
    queryKey: ['prestamos', 'pendientes'],
    queryFn: obtenerPrestamosPendientes,
  })
}
export function useRegistrarDevolucion() {
  const cliente = useQueryClient()
  return useMutation({
    mutationFn: ({ prestamo, fecha }: { prestamo: PrestamoPendiente; fecha: string }) =>
      registrarDevolucion(prestamo, fecha),
    onSuccess: () =>
      Promise.all([
        cliente.invalidateQueries({ queryKey: ['prestamos'] }),
        cliente.invalidateQueries({ queryKey: ['credenciales'] }),
        cliente.invalidateQueries({ queryKey: ['ejemplares'] }),
        cliente.invalidateQueries({ queryKey: ['materiales'] }),
        cliente.invalidateQueries({ queryKey: ['personas'] }),
      ]),
  })
}
export function useRenovarPrestamo() {
  const cliente = useQueryClient()
  return useMutation({
    mutationFn: ({
      prestamoId,
      fechaLimite,
    }: {
      prestamoId: number
      fechaLimite: string
    }) => renovarPrestamo(prestamoId, fechaLimite),
    onSuccess: () =>
      Promise.all([
        cliente.invalidateQueries({ queryKey: ['prestamos'] }),
        cliente.invalidateQueries({ queryKey: ['credenciales'] }),
      ]),
  })
}
