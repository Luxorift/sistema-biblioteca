import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { buscarMateriales } from '@/features/buscar-materiales/api'
import {
  obtenerCatalogo,
  obtenerCatalogoSimple,
  obtenerUbicaciones,
} from '@/features/catalogos/api'
import { obtenerPrestamosPendientes } from '@/features/devoluciones/api'
import { obtenerEjemplaresDetallados } from '@/features/ejemplares/api'
import { obtenerReservas } from '@/features/reservas/api'

const ESPERA_INICIAL_MS = 8000
const RENOVAR_CADA_MS = 12 * 60 * 60 * 1000

// Deja guardado lo que se necesita si se corta internet, aunque hoy no se haya abierto esa
// pantalla. Importa cada api.ts directamente: el index.ts traería las pantallas enteras a la
// carga inicial. Espera un poco para no hacer más lenta la entrada.
export function usePrepararSinConexion() {
  const cliente = useQueryClient()
  useEffect(() => {
    const espera = window.setTimeout(async () => {
      const consultas = [
        { queryKey: ['materiales', 'lista'], queryFn: buscarMateriales },
        { queryKey: ['prestamos', 'pendientes'], queryFn: obtenerPrestamosPendientes },
        { queryKey: ['ejemplares', 'detallados'], queryFn: obtenerEjemplaresDetallados },
        { queryKey: ['reservas'], queryFn: obtenerReservas },
        // Las usan los filtros y formularios de materiales.
        { queryKey: ['catalogos', 'ubicaciones'], queryFn: obtenerUbicaciones },
        {
          queryKey: ['catalogos', 'editoriales'],
          queryFn: () => obtenerCatalogoSimple('editoriales'),
        },
        ...(['tipos_material', 'categorias'] as const).map((tabla) => ({
          queryKey: ['catalogos', tabla],
          queryFn: () => obtenerCatalogo(tabla),
        })),
      ]
      for (const consulta of consultas)
        await cliente.prefetchQuery({ ...consulta, staleTime: RENOVAR_CADA_MS } as never)
    }, ESPERA_INICIAL_MS)
    return () => window.clearTimeout(espera)
  }, [cliente])
}
