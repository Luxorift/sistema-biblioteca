import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  iniciarInventario,
  obtenerUltimoInventario,
  registrarLectura,
  terminarInventario,
} from './api'
import type { Inventario, LecturaInventario } from './types'

const claveInventario = ['inventario']

export function useUltimoInventario() {
  return useQuery({
    queryKey: claveInventario,
    queryFn: obtenerUltimoInventario,
    // Varias personas pueden escanear a la vez, cada una en su estante.
    refetchInterval: 60_000,
  })
}

export function useIniciarInventario() {
  const cliente = useQueryClient()
  return useMutation({
    mutationFn: iniciarInventario,
    // Si otra persona lo inició antes, falla: al recargar se continúa el suyo.
    onSettled: () =>
      Promise.all(
        [claveInventario, ['ejemplares']].map((queryKey) =>
          cliente.invalidateQueries({ queryKey }),
        ),
      ),
  })
}

export function useRegistrarLectura(inventarioId: number) {
  const cliente = useQueryClient()
  return useMutation({
    mutationFn: (lectura: LecturaInventario) => registrarLectura(inventarioId, lectura),
    // Sin esperar a la recarga: se escanea un libro tras otro.
    onSuccess: (_, lectura) =>
      cliente.setQueryData<Inventario | null>(
        claveInventario,
        (actual) =>
          actual && {
            ...actual,
            lecturas: [
              ...actual.lecturas.filter(
                ({ ejemplarId }) => ejemplarId !== lectura.ejemplarId,
              ),
              lectura,
            ],
          },
      ),
  })
}

export function useTerminarInventario() {
  const cliente = useQueryClient()
  return useMutation({
    mutationFn: terminarInventario,
    onSettled: () => cliente.invalidateQueries({ queryKey: claveInventario }),
  })
}
