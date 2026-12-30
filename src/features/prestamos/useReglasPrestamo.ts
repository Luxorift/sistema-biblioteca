import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { guardarReglasPrestamo, obtenerReglasPrestamo } from './api'

const claveReglas = ['reglas-prestamo']

export function useReglasPrestamo() {
  return useQuery({ queryKey: claveReglas, queryFn: obtenerReglasPrestamo })
}

export function useGuardarReglasPrestamo() {
  const cliente = useQueryClient()
  return useMutation({
    mutationFn: guardarReglasPrestamo,
    onSuccess: () => cliente.invalidateQueries({ queryKey: claveReglas }),
  })
}
