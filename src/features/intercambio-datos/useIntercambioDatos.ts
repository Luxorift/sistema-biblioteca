import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  importarInventario,
  importarPersonas,
  obtenerContextoImportacion,
  obtenerDnisRegistrados,
} from './api'

export function useContextoImportacion() {
  return useQuery({
    queryKey: ['intercambio', 'contexto'],
    queryFn: obtenerContextoImportacion,
    staleTime: 0,
  })
}
export function useImportarInventario() {
  const cliente = useQueryClient()
  return useMutation({
    mutationFn: importarInventario,
    onSuccess: () =>
      Promise.all(
        ['intercambio', 'catalogos', 'materiales', 'ejemplares', 'etiquetas'].map(
          (clave) => cliente.invalidateQueries({ queryKey: [clave] }),
        ),
      ),
  })
}
export function useDnisRegistrados() {
  return useQuery({
    queryKey: ['personas', 'dnis'],
    queryFn: obtenerDnisRegistrados,
    staleTime: 0,
  })
}
export function useImportarPersonas() {
  const cliente = useQueryClient()
  return useMutation({
    mutationFn: importarPersonas,
    onSuccess: () =>
      Promise.all([
        cliente.invalidateQueries({ queryKey: ['personas'] }),
        cliente.invalidateQueries({ queryKey: ['catalogos', 'tipos-persona'] }),
      ]),
  })
}
