import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { anularPrestamo, obtenerPrestamosHistoricos } from './api'
import type { PrestamoHistorico } from './types'

export function usePrestamosHistoricos() {
  return useQuery<PrestamoHistorico[]>({
    queryKey: ['prestamos', 'historico'],
    queryFn: obtenerPrestamosHistoricos,
  })
}

export function useAnularPrestamo() {
  const cliente = useQueryClient()
  return useMutation({
    mutationFn: ({ prestamoId, motivo }: { prestamoId: number; motivo: string }) =>
      anularPrestamo(prestamoId, motivo),
    onSuccess: () =>
      Promise.all(
        ['prestamos', 'credenciales', 'ejemplares', 'materiales', 'personas'].map(
          (clave) => cliente.invalidateQueries({ queryKey: [clave] }),
        ),
      ),
  })
}
