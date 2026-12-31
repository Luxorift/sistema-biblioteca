import { Plus, Printer } from 'lucide-react'
import { BotonEnlace } from '@/components/ui/BotonEnlace'
import { Button } from '@/components/ui/Button'
import { ResumenOperacion } from '@/components/ui/ResumenOperacion'
import type { ResumenMaterial } from '../types'

interface ResumenExitoProps {
  resumen: ResumenMaterial
  onOtro: () => void
}

export function ResumenExito({ resumen, onOtro }: ResumenExitoProps) {
  const cantidad = resumen.codigos.length
  return (
    <ResumenOperacion
      titulo="Material guardado"
      descripcion={`${resumen.titulo}. Se registraron ${cantidad} ${cantidad === 1 ? 'copia' : 'copias'}.`}
      acciones={
        <>
          <Button icono={Plus} onClick={onOtro}>
            Agregar otro material
          </Button>
          <BotonEnlace icono={Printer} to={`/etiquetas?materialId=${resumen.materialId}`}>
            Imprimir etiquetas
          </BotonEnlace>
        </>
      }
    >
      <div>
        <h3 className="text-xl font-bold">Códigos generados</h3>
        <ul className="mt-2 grid gap-2 sm:grid-cols-2">
          {resumen.codigos.map((codigo) => (
            <li key={codigo} className="bg-papel rounded-lg px-3 py-2 font-bold">
              {codigo}
            </li>
          ))}
        </ul>
      </div>
    </ResumenOperacion>
  )
}
