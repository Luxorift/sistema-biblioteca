import {
  dehydrate,
  hydrate,
  type DehydratedState,
  type QueryClient,
} from '@tanstack/react-query'

// Copia de lo último consultado, para poder mirarla sin internet. Solo lo necesario para
// encontrar un libro y saber quién lo tiene; se borra al cerrar sesión.
const GUARDAR = new Set([
  'perfil',
  'catalogos',
  'materiales/lista',
  'ejemplares/detallados',
  'prestamos/pendientes',
  'reservas',
  'catalogo-publico',
])
const DIAS_VALIDA = 7
const ESPERA_PARA_GUARDAR_MS = 2000

const BASE = 'biblioteca-sin-conexion'
const TABLA = 'copia'
const CLAVE = 'consultas'

interface Copia {
  guardadaEn: number
  consultas: DehydratedState
}

const seGuarda = ([primera, segunda]: readonly unknown[]) =>
  GUARDAR.has(String(primera)) || GUARDAR.has(`${String(primera)}/${String(segunda)}`)

function pedir<Valor>(
  modo: IDBTransactionMode,
  accion: (tabla: IDBObjectStore) => IDBRequest<Valor>,
): Promise<Valor> {
  return new Promise((resolver, rechazar) => {
    const apertura = indexedDB.open(BASE, 1)
    apertura.onupgradeneeded = () => apertura.result.createObjectStore(TABLA)
    apertura.onerror = () => rechazar(apertura.error)
    apertura.onsuccess = () => {
      const base = apertura.result
      const pedido = accion(base.transaction(TABLA, modo).objectStore(TABLA))
      pedido.onsuccess = () => resolver(pedido.result)
      pedido.onerror = () => rechazar(pedido.error)
      pedido.transaction!.oncomplete = () => base.close()
    }
  })
}

export async function borrarCopia(): Promise<void> {
  if (!('indexedDB' in window)) return
  await pedir('readwrite', (tabla) => tabla.delete(CLAVE)).catch(() => {})
}

/** Recupera la copia y desde entonces la mantiene al día. Nunca impide abrir el sistema. */
export async function usarCopiaLocal(cliente: QueryClient): Promise<void> {
  if (!('indexedDB' in window)) return
  try {
    const copia: Copia | undefined = await pedir('readonly', (tabla) => tabla.get(CLAVE))
    const vence = (copia?.guardadaEn ?? 0) + DIAS_VALIDA * 86_400_000
    if (copia && vence > Date.now()) {
      hydrate(cliente, copia.consultas)
      // Pudo quedar atrás de lo último que se guardó: se muestra, pero se consulta otra vez.
      await cliente.invalidateQueries({ refetchType: 'none' })
    } else await borrarCopia()
  } catch {
    // Navegación privada o disco lleno: se trabaja solo con internet.
    return
  }

  let espera = 0
  cliente.getQueryCache().subscribe(({ type, query }) => {
    if (type !== 'updated' || !seGuarda(query.queryKey)) return
    window.clearTimeout(espera)
    espera = window.setTimeout(() => {
      const consultas = dehydrate(cliente, {
        shouldDehydrateQuery: ({ queryKey, state }) =>
          state.data !== undefined && seGuarda(queryKey),
        shouldDehydrateMutation: () => false,
      })
      // Al salir se vacía la memoria: no hay que volver a escribir una copia vacía.
      if (!consultas.queries.length) return
      const copia: Copia = { guardadaEn: Date.now(), consultas }
      void pedir('readwrite', (tabla) => tabla.put(copia, CLAVE)).catch(() => {})
    }, ESPERA_PARA_GUARDAR_MS)
  })
}
