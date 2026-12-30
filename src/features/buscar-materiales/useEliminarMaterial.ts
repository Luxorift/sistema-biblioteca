import { useMutation, useQueryClient } from '@tanstack/react-query'
import { eliminarMaterial } from './api'

export function useEliminarMaterial() {
  const cliente = useQueryClient()
  return useMutation({
    mutationFn: eliminarMaterial,
    onSuccess: () =>
      Promise.all(
        ['materiales', 'ejemplares', 'etiquetas', 'intercambio'].map((clave) =>
          cliente.invalidateQueries({ queryKey: [clave] }),
        ),
      ),
  })
}
