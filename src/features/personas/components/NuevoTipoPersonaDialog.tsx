import { Check } from 'lucide-react'
import { useState } from 'react'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { TextField } from '@/components/ui/TextField'
import { useCrearTipoPersona } from '../usePersonas'

interface NuevoTipoPersonaDialogProps {
  onCerrar: () => void
  onCreado: (tipoId: number) => void
}

export function NuevoTipoPersonaDialog({
  onCerrar,
  onCreado,
}: NuevoTipoPersonaDialogProps) {
  const crear = useCrearTipoPersona()
  const [nombre, setNombre] = useState('')
  const [error, setError] = useState<string | null>(null)

  const guardar = async () => {
    setError(null)
    if (!nombre.trim()) {
      setError('Escribe el tipo de persona.')
      return
    }
    try {
      const tipo = await crear.mutateAsync(nombre)
      onCreado(tipo.id)
      onCerrar()
    } catch {
      setError('No se pudo guardar el tipo. Puede que ya exista.')
    }
  }

  return (
    <Dialog abierto titulo="Agregar tipo de persona" onCerrar={onCerrar}>
      <div className="space-y-5">
        {error && <Alert>{error}</Alert>}
        <TextField
          label="Tipo de persona"
          value={nombre}
          onChange={(evento) => setNombre(evento.target.value)}
          autoFocus
        />
        <div className="flex flex-wrap gap-3">
          <Button icono={Check} onClick={() => void guardar()} disabled={crear.isPending}>
            {crear.isPending ? 'Guardando…' : 'Guardar tipo'}
          </Button>
          <Button variante="secundario" onClick={onCerrar}>
            Cancelar
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
