import { BookOpen, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/TextField'
import type { MaterialEncontrado } from '@/features/buscar-materiales/types'
import { coincide } from '@/lib/texto'

interface ElegirMaterialProps {
  materiales: MaterialEncontrado[]
  elegido: MaterialEncontrado | null
  onElegir: (material: MaterialEncontrado | null) => void
}

const MAXIMO_RESULTADOS = 8

const libres = ({ copias }: MaterialEncontrado) =>
  copias.filter(({ estado }) => estado === 'disponible').length

export function ElegirMaterial({ materiales, elegido, onElegir }: ElegirMaterialProps) {
  const [buscar, setBuscar] = useState('')
  if (elegido)
    return (
      <div className="space-y-3">
        <div className="bg-papel flex flex-wrap items-center justify-between gap-3 rounded-xl p-4">
          <p>
            <strong>{elegido.titulo}</strong>
            {elegido.autores.length > 0 && ` · ${elegido.autores.join(', ')}`}
          </p>
          <Button icono={RotateCcw} variante="secundario" onClick={() => onElegir(null)}>
            Cambiar material
          </Button>
        </div>
        {libres(elegido) > 0 && (
          <Alert>
            Hay copias disponibles de este material: puedes prestarlo ahora sin
            reservarlo.
          </Alert>
        )}
      </div>
    )
  const encontrados = buscar.trim()
    ? materiales.filter((material) =>
        coincide(`${material.titulo} ${material.autores.join(' ')}`, buscar),
      )
    : []
  return (
    <div className="space-y-4">
      <TextField
        label="Material: título o autor"
        value={buscar}
        onChange={(evento) => setBuscar(evento.target.value)}
        autoComplete="off"
      />
      <ul className="grid gap-2" aria-label="Materiales encontrados">
        {encontrados.slice(0, MAXIMO_RESULTADOS).map((material) => (
          <li key={material.id}>
            <Button
              icono={BookOpen}
              variante="secundario"
              className="w-full justify-start text-left"
              onClick={() => {
                setBuscar('')
                onElegir(material)
              }}
            >
              {material.titulo}
              {material.autores.length > 0 && ` · ${material.autores.join(', ')}`} ·{' '}
              {libres(material)} de {material.copias.length} disponibles
            </Button>
          </li>
        ))}
      </ul>
      {encontrados.length > MAXIMO_RESULTADOS && (
        <p className="text-tinta-suave">
          Hay {encontrados.length} resultados. Escribe más letras para ver menos.
        </p>
      )}
      {buscar.trim() && !encontrados.length && (
        <p className="font-bold">No hay materiales con ese título o autor.</p>
      )}
    </div>
  )
}
