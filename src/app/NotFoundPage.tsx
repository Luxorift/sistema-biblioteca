import { PaginaCentrada } from '@/components/layout/PaginaCentrada'
import { Enlace } from '@/components/ui/Enlace'

export function NotFoundPage() {
  return (
    <PaginaCentrada titulo="No encontramos esa página">
      <p className="text-tinta-suave text-xl">Puede que el enlace esté mal escrito.</p>
      <Enlace to="/">Ir al inicio</Enlace>
    </PaginaCentrada>
  )
}
