import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/cn'
import { clasesTono, type Tono } from './estilos'

interface TarjetaCifraProps {
  titulo: string
  valor: number | string
  tono?: Tono
  /** Aclaración o comparación, debajo de la cifra. */
  detalle?: string
  /** Pantalla donde se atiende: toda la tarjeta se puede pulsar. */
  a?: string
}

export function TarjetaCifra({
  titulo,
  valor,
  tono = 'neutro',
  detalle,
  a,
}: TarjetaCifraProps) {
  const clases = cn('shadow-tarjeta block rounded-2xl border p-4', clasesTono[tono])
  const contenido = (
    <>
      <p className="text-lg">{titulo}</p>
      <p className="flex items-center justify-between text-3xl font-bold">
        {valor}
        {a && <ArrowRight aria-hidden size={24} className="shrink-0 print:hidden" />}
      </p>
      {detalle && <p className="mt-1 text-base">{detalle}</p>}
    </>
  )
  return a ? (
    <Link
      to={a}
      className={cn(
        clases,
        'hover:border-realce transition-all hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0',
      )}
    >
      {contenido}
    </Link>
  ) : (
    <div className={clases}>{contenido}</div>
  )
}
