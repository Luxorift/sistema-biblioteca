import { ArrowLeft, ArrowRight } from 'lucide-react'
import { Button } from './Button'

interface PaginacionProps {
  pagina: number
  paginas: number
  onCambiar: (pagina: number) => void
  etiqueta: string
}

export function Paginacion({ pagina, paginas, onCambiar, etiqueta }: PaginacionProps) {
  if (paginas <= 1) return null
  return (
    <nav className="flex flex-wrap items-center gap-4" aria-label={etiqueta}>
      <Button
        variante="secundario"
        icono={ArrowLeft}
        disabled={pagina === 0}
        onClick={() => onCambiar(pagina - 1)}
      >
        Anterior
      </Button>
      <p aria-live="polite">
        Página {pagina + 1} de {paginas}
      </p>
      <Button
        variante="secundario"
        disabled={pagina + 1 >= paginas}
        onClick={() => onCambiar(pagina + 1)}
      >
        Siguiente
        <ArrowRight aria-hidden size={20} />
      </Button>
    </nav>
  )
}
