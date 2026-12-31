import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { cancelarReserva, obtenerReservas, reservarMaterial } from './api'

const claveReservas = ['reservas']

export function useReservas() {
  // Cada préstamo o devolución puede cambiar el turno: se consulta siempre de nuevo.
  return useQuery({ queryKey: claveReservas, queryFn: obtenerReservas, staleTime: 0 })
}

function useCambiarReservas<Datos>(cambiar: (datos: Datos) => Promise<void>) {
  const cliente = useQueryClient()
  return useMutation({
    mutationFn: cambiar,
    onSettled: () => cliente.invalidateQueries({ queryKey: claveReservas }),
  })
}

export const useReservarMaterial = () => useCambiarReservas(reservarMaterial)
export const useCancelarReserva = () => useCambiarReservas(cancelarReserva)
