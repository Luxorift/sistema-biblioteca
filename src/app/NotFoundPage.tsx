import { House } from 'lucide-react'
import { PaginaCentrada } from '@/components/layout/PaginaCentrada'
import { BotonEnlace } from '@/components/ui/BotonEnlace'

export function NotFoundPage() {
  return (
    <PaginaCentrada titulo="No encontramos esa página">
      <p className="text-tinta-suave text-xl">Puede que el enlace esté mal escrito.</p>
      <BotonEnlace icono={House} to="/">
        Ir al inicio
      </BotonEnlace>
    </PaginaCentrada>
  )
}
