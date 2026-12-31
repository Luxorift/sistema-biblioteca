import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  actualizarPersona,
  consultarCredencial,
  crearPersona,
  crearTipoPersona,
  eliminarPersona,
  obtenerAlumnosPorGrado,
  obtenerPersonas,
  obtenerTiposPersona,
  pasarDeGrado,
} from './api'
import type { FiltrosPersonas } from './api'
import type { DatosActualizarPersona } from './types'

export function usePersonas(filtros: FiltrosPersonas, activa = true) {
  return useQuery({
    queryKey: ['personas', 'lista', filtros],
    queryFn: () => obtenerPersonas(filtros),
    enabled: activa,
  })
}
export function useTiposPersona() {
  return useQuery({
    queryKey: ['catalogos', 'tipos-persona'],
    queryFn: obtenerTiposPersona,
  })
}
export function useCrearPersona() {
  const cliente = useQueryClient()
  return useMutation({
    mutationFn: crearPersona,
    onSuccess: () => {
      void cliente.invalidateQueries({ queryKey: ['personas'] })
      void cliente.invalidateQueries({ queryKey: ['credenciales'] })
      void cliente.invalidateQueries({ queryKey: ['prestamos'] })
      void cliente.invalidateQueries({ queryKey: ['ejemplares'] })
    },
  })
}
export function useActualizarPersona() {
  const cliente = useQueryClient()
  return useMutation({
    mutationFn: ({
      personaId,
      datos,
    }: {
      personaId: number
      datos: DatosActualizarPersona
    }) => actualizarPersona(personaId, datos),
    onSuccess: () => {
      void cliente.invalidateQueries({ queryKey: ['personas'] })
      void cliente.invalidateQueries({ queryKey: ['credenciales'] })
      void cliente.invalidateQueries({ queryKey: ['prestamos'] })
      void cliente.invalidateQueries({ queryKey: ['ejemplares'] })
    },
  })
}
export function useEliminarPersona() {
  const cliente = useQueryClient()
  return useMutation({
    mutationFn: eliminarPersona,
    onSuccess: () => cliente.invalidateQueries({ queryKey: ['personas'] }),
  })
}
export function useAlumnosPorGrado() {
  return useQuery({
    queryKey: ['personas', 'por-grado'],
    queryFn: obtenerAlumnosPorGrado,
    // Se va a cambiar a todos: el número que se confirma debe ser el de ahora.
    staleTime: 0,
  })
}
export function usePasarDeGrado() {
  const cliente = useQueryClient()
  return useMutation({
    mutationFn: pasarDeGrado,
    onSuccess: () =>
      Promise.all(
        ['personas', 'credenciales', 'prestamos', 'reservas'].map((clave) =>
          cliente.invalidateQueries({ queryKey: [clave] }),
        ),
      ),
  })
}
export function useCrearTipoPersona() {
  const cliente = useQueryClient()
  return useMutation({
    mutationFn: crearTipoPersona,
    onSuccess: () =>
      cliente.invalidateQueries({ queryKey: ['catalogos', 'tipos-persona'] }),
  })
}

export function useConsultarCredencial(codigo: string) {
  return useQuery({
    queryKey: ['credenciales', codigo],
    queryFn: () => consultarCredencial(codigo),
    enabled: Boolean(codigo),
    staleTime: 0,
    refetchOnWindowFocus: true,
    refetchInterval: 60_000,
  })
}
