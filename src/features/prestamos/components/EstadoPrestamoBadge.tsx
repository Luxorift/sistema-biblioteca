import type { PrestamoHistorico } from '../types'

interface Props {
  prestamo: PrestamoHistorico
}

// Claves → texto visible y clases Tailwind con tokens del sistema de diseño.
const CONFIG: Record<string, { texto: string; clases: string }> = {
  pendiente: {
    texto: 'Pendiente',
    clases: 'bg-papel text-tinta border-borde',
  },
  devuelto: {
    texto: 'Devuelto',
    clases: 'bg-green-100 text-green-900 border-green-400',
  },
  atrasado: {
    texto: 'Atrasado',
    clases: 'bg-red-100 text-peligro border-peligro',
  },
  anulado: {
    texto: 'Anulado',
    clases: 'bg-papel text-tinta-suave border-borde',
  },
  devueltoTarde: {
    texto: 'Devuelto con atraso',
    clases: 'bg-amber-100 text-amber-900 border-amber-400',
  },
}

function resolverEstado(prestamo: PrestamoHistorico): string {
  if (prestamo.anulado) return 'anulado'
  if (prestamo.fechaDevolucion)
    return prestamo.estaAtrasado ? 'devueltoTarde' : 'devuelto'
  return prestamo.estaAtrasado ? 'atrasado' : 'pendiente'
}

export function EstadoPrestamoBadge({ prestamo }: Props) {
  const clave = resolverEstado(prestamo)
  const cfg = CONFIG[clave]
  return (
    <span
      className={`inline-flex items-center rounded-full border-2 px-3 py-0.5 text-sm font-bold ${cfg.clases}`}
    >
      {cfg.texto}
    </span>
  )
}
