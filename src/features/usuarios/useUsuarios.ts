import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  actualizarUsuario,
  cambiarContrasenaUsuario,
  cambiarEstadoUsuario,
  crearUsuario,
  obtenerUsuarios,
} from './api'
import type { ActualizarUsuarioInput, CrearUsuarioInput } from './types'

export function useUsuarios() {
  return useQuery({
    queryKey: ['usuarios'],
    queryFn: obtenerUsuarios,
  })
}

export function useCrearUsuario() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CrearUsuarioInput) => crearUsuario(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['usuarios'] })
    },
  })
}

export function useActualizarUsuario() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: ActualizarUsuarioInput }) =>
      actualizarUsuario(id, input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['usuarios'] })
    },
  })
}

export function useCambiarContrasenaUsuario() {
  return useMutation({
    mutationFn: ({ id, contrasena }: { id: string; contrasena: string }) =>
      cambiarContrasenaUsuario(id, contrasena),
  })
}

export function useCambiarEstadoUsuario() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, activo }: { id: string; activo: boolean }) =>
      cambiarEstadoUsuario(id, activo),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['usuarios'] })
    },
  })
}
