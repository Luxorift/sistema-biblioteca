import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { cambiarConsultaPublica, guardarReglasPrestamo, obtenerAjustes } from './api'

const claveAjustes = ['ajustes']

export function useAjustes() {
  return useQuery({ queryKey: claveAjustes, queryFn: obtenerAjustes })
}

function useCambiarAjustes<Datos>(cambiar: (datos: Datos) => Promise<void>) {
  const cliente = useQueryClient()
  return useMutation({
    mutationFn: cambiar,
    onSuccess: () => cliente.invalidateQueries({ queryKey: claveAjustes }),
  })
}

export const useGuardarReglasPrestamo = () => useCambiarAjustes(guardarReglasPrestamo)
export const useCambiarConsultaPublica = () => useCambiarAjustes(cambiarConsultaPublica)
