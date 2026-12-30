import { Printer } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { DatePicker } from '@/components/ui/DatePicker'
import type { PrestamoHistorico } from '@/features/prestamos'
import { fechaBiblioteca, formatearFecha } from '@/lib/fechas'
import { resumirPeriodo } from '../calcularReportes'
import { TablaRanking } from './TablaRanking'

export function MasPrestados({ prestamos }: { prestamos: PrestamoHistorico[] }) {
  const hoy = fechaBiblioteca()
  const [desde, setDesde] = useState(`${hoy.slice(0, 4)}-01-01`)
  const [hasta, setHasta] = useState(hoy)
  const resumen = useMemo(
    () => resumirPeriodo(prestamos, desde, hasta),
    [prestamos, desde, hasta],
  )

  return (
    <div className="space-y-6">
      <div className="grid items-end gap-4 md:grid-cols-3 print:hidden">
        <DatePicker label="Desde" value={desde} onChange={setDesde} max={hasta || hoy} />
        <DatePicker
          label="Hasta"
          value={hasta}
          onChange={setHasta}
          min={desde || undefined}
          max={hoy}
        />
        <Button disabled={!resumen.prestamos} onClick={() => window.print()}>
          <Printer aria-hidden size={20} />
          Imprimir reporte
        </Button>
      </div>
      <div>
        <h2 className="text-2xl font-bold">
          Préstamos {desde ? `del ${formatearFecha(desde)}` : 'desde el inicio'} al{' '}
          {formatearFecha(hasta || hoy)}
        </h2>
        <p className="text-tinta-suave">
          {resumen.prestamos} {resumen.prestamos === 1 ? 'préstamo' : 'préstamos'} ·{' '}
          {resumen.materiales.length}{' '}
          {resumen.materiales.length === 1 ? 'título' : 'títulos'} · {resumen.personas}{' '}
          {resumen.personas === 1 ? 'persona' : 'personas'}
        </p>
      </div>
      {resumen.prestamos ? (
        <div className="grid items-start gap-6 lg:grid-cols-2 print:grid-cols-1">
          <TablaRanking titulo="Materiales más prestados" puestos={resumen.materiales} />
          <TablaRanking titulo="Quiénes llevan más" puestos={resumen.lectores} />
        </div>
      ) : (
        <p className="border-borde rounded-2xl border-2 bg-white p-8 text-center text-xl font-bold">
          No hay préstamos entre esas fechas.
        </p>
      )}
    </div>
  )
}
