import { Edit2, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { SinResultados } from '@/components/ui/SinResultados'
import { Tabla } from '@/components/ui/Tabla'
import { TextField } from '@/components/ui/TextField'
import { coincide } from '@/lib/texto'
import type { MetaCatalogo, OpcionCatalogo } from '../types'

interface Props {
  elementos: OpcionCatalogo[]
  meta: MetaCatalogo
  onEditar: (item: OpcionCatalogo) => void
  onEliminar: (item: OpcionCatalogo) => void
}

export function TablaCatalogoSimple({ elementos, meta, onEditar, onEliminar }: Props) {
  const [busqueda, setBusqueda] = useState('')

  const filtrados = useMemo(
    () => elementos.filter((item) => coincide(item.nombre, busqueda)),
    [elementos, busqueda],
  )

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="w-full sm:max-w-md">
          <TextField
            label={`Buscar en ${meta.titulo.toLowerCase()}`}
            placeholder="Escribe para filtrar…"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
        </div>
        <p className="text-tinta-suave">
          {filtrados.length} de {elementos.length} {meta.titulo.toLowerCase()}
        </p>
      </div>

      {filtrados.length === 0 ? (
        <SinResultados
          titulo={
            busqueda
              ? 'No se encontraron coincidencias'
              : `Aún no hay ${meta.titulo.toLowerCase()} registrados`
          }
        >
          {busqueda
            ? 'Prueba escribiendo otro término de búsqueda.'
            : `Usa el botón "Agregar nuevo ${meta.singular}" para registrar el primero.`}
        </SinResultados>
      ) : (
        <Tabla columnas={['Nombre', 'Acciones']} anchoMinimo="min-w-[500px]">
          <tbody>
            {filtrados.map((item) => (
              <tr key={item.id}>
                <td className="font-bold">{item.nombre}</td>
                <td>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      variante="secundario"
                      onClick={() => onEditar(item)}
                      aria-label={`Editar ${item.nombre}`}
                    >
                      <Edit2 aria-hidden size={18} />
                      Editar
                    </Button>
                    <Button
                      variante="peligro-suave"
                      onClick={() => onEliminar(item)}
                      aria-label={`Eliminar ${item.nombre}`}
                    >
                      <Trash2 aria-hidden size={18} />
                      Eliminar
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </Tabla>
      )}
    </div>
  )
}
