import { useRef, useState, type FormEvent, type ReactNode } from 'react'
import { Button } from '@/components/ui/Button'
import { TextField } from '@/components/ui/TextField'
import { irAlPaso } from '@/lib/guiarNavegacion'
import { identificarCodigo } from '../identificarCodigo'
import { useLector } from '../LectorContext'

interface EntradaCodigoProps {
  /** Botones adicionales, junto al de consultar. */
  children?: ReactNode
}

// Un solo campo para libros y personas: el sistema reconoce cuál es.
export function EntradaCodigo({ children }: EntradaCodigoProps) {
  const { recibir } = useLector()
  const campoRef = useRef<HTMLInputElement>(null)
  const [entrada, setEntrada] = useState('')
  const [error, setError] = useState('')

  const enviar = (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault()
    const codigo = identificarCodigo(entrada)
    if (codigo.tipo === 'desconocido') {
      setError(codigo.motivo)
      irAlPaso(campoRef)
      return
    }
    setEntrada('')
    setError('')
    recibir(codigo)
  }

  return (
    <form onSubmit={enviar} className="flex flex-wrap items-end gap-3">
      <div className="min-w-56 flex-1">
        <TextField
          ref={campoRef}
          label="Código de libro o persona"
          value={entrada}
          onChange={(evento) => {
            setEntrada(evento.target.value)
            setError('')
          }}
          placeholder="BIB-000001 o PER-000001"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          error={error || undefined}
        />
      </div>
      <Button type="submit" variante="secundario">
        Consultar
      </Button>
      {children}
    </form>
  )
}
