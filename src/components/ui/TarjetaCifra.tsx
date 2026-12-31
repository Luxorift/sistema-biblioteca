import { clasesTono, type Tono } from './estilos'

interface TarjetaCifraProps {
  titulo: string
  valor: number
  tono?: Tono
}

export function TarjetaCifra({ titulo, valor, tono = 'neutro' }: TarjetaCifraProps) {
  return (
    <div className={`shadow-tarjeta rounded-2xl border p-4 ${clasesTono[tono]}`}>
      <p className="text-lg">{titulo}</p>
      <p className="text-3xl font-bold">{valor}</p>
    </div>
  )
}
