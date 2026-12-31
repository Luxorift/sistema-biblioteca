import { Search } from 'lucide-react'
import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/TextField'
import { irAlPaso } from '@/lib/guiarNavegacion'
import { useBuscarPorDni } from '@/features/personas/usePersonas'
import {
  completarCodigo,
  identificarCodigo,
  type CodigoEscaneado,
} from '../identificarCodigo'
import { useLector } from '../LectorContext'

interface EntradaCodigoProps {
  /** Botones adicionales, junto al de consultar. */
  children?: ReactNode
}

// Un solo campo para libros y personas: el sistema reconoce cuál es.
export function EntradaCodigo({ children }: EntradaCodigoProps) {
  const { recibir } = useLector()
  const buscarPorDni = useBuscarPorDni()
  const campoRef = useRef<HTMLInputElement>(null)
  const [entrada, setEntrada] = useState('')
  const [error, setError] = useState('')

  const rechazar = (motivo: string) => {
    setError(motivo)
    irAlPaso(campoRef)
  }
  const aceptar = (codigo: CodigoEscaneado) => {
    setEntrada('')
    setError('')
    recibir(codigo)
  }
  const enviar = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault()
    const dni = entrada.trim()
    if (/^\d{8}$/.test(dni)) {
      try {
        const codigo = await buscarPorDni.mutateAsync(dni)
        if (codigo) aceptar({ tipo: 'persona', codigo })
        else rechazar('No hay ninguna persona registrada con ese DNI.')
      } catch {
        rechazar('No se pudo buscar el DNI. Revisa tu conexión e intenta de nuevo.')
      }
      return
    }
    const codigo = identificarCodigo(completarCodigo(entrada))
    if (codigo.tipo === 'desconocido') rechazar(codigo.motivo)
    else aceptar(codigo)
  }

  return (
    <form
      onSubmit={(evento) => void enviar(evento)}
      className="flex flex-wrap items-end gap-3"
    >
      <div className="min-w-56 flex-1">
        <TextField
          ref={campoRef}
          label="Código de libro, credencial o DNI"
          value={entrada}
          onChange={(evento) => {
            setEntrada(evento.target.value)
            setError('')
          }}
          placeholder="Ej.: BIB-000001"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          error={error || undefined}
        />
      </div>
      <Button
        icono={Search}
        type="submit"
        variante="secundario"
        disabled={buscarPorDni.isPending}
      >
        {buscarPorDni.isPending ? 'Buscando…' : 'Consultar'}
      </Button>
      {children}
    </form>
  )
}
