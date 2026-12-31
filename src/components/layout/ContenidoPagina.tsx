import type { ReactNode } from 'react'
import { SinResultados } from '@/components/ui/SinResultados'
import { useFaltanDatos } from '@/lib/sinConexion/useConexion'

// Sin internet, una lista sin cargar parecería vacía. Se oculta en vez de quitarla para no
// perder lo que se estaba escribiendo: reaparece igual cuando vuelve la conexión.
export function ContenidoPagina({ children }: { children: ReactNode }) {
  const faltanDatos = useFaltanDatos()
  return (
    <>
      {faltanDatos && (
        <SinResultados titulo="Esta pantalla necesita internet">
          Lo que falta no está guardado en este equipo. Aparecerá sola cuando vuelva la
          conexión.
        </SinResultados>
      )}
      <div className={faltanDatos ? 'hidden' : 'contents'}>{children}</div>
    </>
  )
}
