import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { ConfirmarEliminacion } from '@/components/ui/ConfirmarEliminacion'
import { ErrorMaterialConHistorial } from '../api'
import type { MaterialEncontrado } from '../types'
import { useEliminarMaterial } from '../useEliminarMaterial'

interface EliminarMaterialProps {
  material: MaterialEncontrado
  onEliminado: () => void
}

export function EliminarMaterial({ material, onEliminado }: EliminarMaterialProps) {
  const eliminar = useEliminarMaterial()
  const [abierto, setAbierto] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const confirmar = async () => {
    setError(null)
    try {
      await eliminar.mutateAsync(material.id)
      onEliminado()
    } catch (causa) {
      setError(
        causa instanceof ErrorMaterialConHistorial
          ? 'Alguna copia de este material ya se prestó, así que no se puede eliminar. Si ya no lo tienes, da de baja sus copias desde Mantenimiento de copias.'
          : 'No se pudo eliminar. Revisa tu conexión e intenta de nuevo.',
      )
    }
  }

  return (
    <>
      <Button
        icono={Trash2}
        variante="peligro-suave"
        onClick={() => {
          setError(null)
          setAbierto(true)
        }}
      >
        Eliminar material
      </Button>
      <ConfirmarEliminacion
        abierto={abierto}
        titulo="Eliminar material"
        error={error}
        eliminando={eliminar.isPending}
        onConfirmar={() => void confirmar()}
        onCerrar={() => setAbierto(false)}
      >
        Vas a eliminar <strong>{material.titulo}</strong> con todas sus copias y códigos
        de barras. Hazlo solo si lo registraste por error.
      </ConfirmarEliminacion>
    </>
  )
}
