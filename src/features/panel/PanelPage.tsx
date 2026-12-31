import {
  BookOpen,
  BookPlus,
  CalendarCheck,
  ChartColumn,
  Clock,
  FileSpreadsheet,
  Printer,
} from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { IndicadorCarga } from '@/components/feedback'
import { Alert } from '@/components/ui/Alert'
import { BotonEnlace } from '@/components/ui/BotonEnlace'
import { Button } from '@/components/ui/Button'
import { EncabezadoPagina } from '@/components/ui/EncabezadoPagina'
import { Pestanas, type Pestana } from '@/components/ui/Pestanas'
import { Select } from '@/components/ui/Select'
import { SinResultados } from '@/components/ui/SinResultados'
import { useBuscarMateriales } from '@/features/buscar-materiales/useBuscarMateriales'
import { usePrestamosHistoricos } from '@/features/prestamos'
import { useReservas } from '@/features/reservas/useReservas'
import { fechaBiblioteca, formatearFecha } from '@/lib/fechas'
import { useEnfocarAlCambiar } from '@/lib/useEnfocarAlCambiar'
import { prestamosValidos } from './calcularPanel'
import { PanelHoy } from './components/PanelHoy'
import { PanelLibros } from './components/PanelLibros'
import { PanelMorosos } from './components/PanelMorosos'
import { PanelPrestamos } from './components/PanelPrestamos'
import { calcularPeriodo, periodos } from './periodos'

type TabPanel = 'hoy' | 'prestamos' | 'libros' | 'morosos'

const pestanas: Pestana<TabPanel>[] = [
  { id: 'hoy', titulo: 'Hoy', icono: CalendarCheck },
  { id: 'prestamos', titulo: 'Préstamos y lectores', icono: ChartColumn },
  { id: 'libros', titulo: 'Libros', icono: BookOpen },
  { id: 'morosos', titulo: 'Morosos', icono: Clock },
]
const conPeriodo = new Set<TabPanel>(['prestamos', 'libros'])

export function PanelPage() {
  const [parametros, setParametros] = useSearchParams()
  const tab = pestanas.find(({ id }) => id === parametros.get('tab')) ?? pestanas[0]
  const idPeriodo =
    periodos.find(({ id }) => id === parametros.get('periodo'))?.id ?? '12-meses'
  const cambiar = (cambios: Record<string, string>) =>
    setParametros({ tab: tab.id, periodo: idPeriodo, ...cambios }, { replace: true })
  const contenidoRef = useEnfocarAlCambiar(tab.id)

  const prestamos = usePrestamosHistoricos()
  const materiales = useBuscarMateriales()
  const reservas = useReservas()
  const consultas = [prestamos, materiales, reservas]

  const hoy = fechaBiblioteca()
  const periodo = calcularPeriodo(idPeriodo, hoy)
  const datos = prestamos.data &&
    materiales.data &&
    reservas.data && {
      prestamos: prestamosValidos(prestamos.data),
      materiales: materiales.data,
      reservas: reservas.data,
      hoy,
    }

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Gráficos de la biblioteca"
        descripcion="Cómo va la biblioteca y qué conviene hacer."
      />
      <Pestanas
        etiqueta="Gráficos"
        pestanas={pestanas}
        activa={tab.id}
        onCambiar={(id) => cambiar({ tab: id })}
      />
      {!datos && consultas.some(({ isError }) => isError) && (
        <Alert>
          No se pudieron cargar los datos. Recarga la página e intenta de nuevo.
        </Alert>
      )}
      {!datos && consultas.every(({ isError }) => !isError) && (
        <IndicadorCarga mensaje="Preparando los gráficos…" />
      )}
      {datos && !datos.materiales.length && (
        <SinResultados icono={BookPlus} titulo="Todavía no hay libros registrados">
          <p>Cuando registres libros y préstamos, aquí verás los gráficos.</p>
          <div className="flex flex-wrap justify-center gap-3">
            <BotonEnlace
              variante="primario"
              icono={BookPlus}
              to="/materiales?tab=agregar"
            >
              Registrar un libro
            </BotonEnlace>
            <BotonEnlace icono={FileSpreadsheet} to="/datos">
              Cargar desde Excel
            </BotonEnlace>
          </div>
        </SinResultados>
      )}
      {datos && datos.materiales.length > 0 && (
        <section ref={contenidoRef} tabIndex={-1} className="destino-flujo space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="text-2xl font-bold">
              {tab.titulo}
              <span className="text-tinta-suave block font-sans text-lg font-normal">
                {!conPeriodo.has(tab.id)
                  ? `Situación al ${formatearFecha(hoy)}`
                  : periodo.desde
                    ? `Del ${formatearFecha(periodo.desde)} al ${formatearFecha(periodo.hasta)}`
                    : `Hasta el ${formatearFecha(periodo.hasta)}`}
              </span>
            </h2>
            <div className="flex flex-wrap items-end gap-3 print:hidden">
              {conPeriodo.has(tab.id) && (
                <div className="min-w-60">
                  <Select
                    label="Ver"
                    value={idPeriodo}
                    onChange={(evento) => cambiar({ periodo: evento.target.value })}
                  >
                    {periodos.map(({ id, nombre }) => (
                      <option key={id} value={id}>
                        {nombre}
                      </option>
                    ))}
                  </Select>
                </div>
              )}
              <Button
                icono={Printer}
                variante="secundario"
                onClick={() => window.print()}
              >
                Imprimir
              </Button>
            </div>
          </div>
          {tab.id === 'hoy' && <PanelHoy {...datos} />}
          {tab.id === 'prestamos' && <PanelPrestamos {...datos} periodo={periodo} />}
          {tab.id === 'libros' && <PanelLibros {...datos} periodo={periodo} />}
          {tab.id === 'morosos' && <PanelMorosos {...datos} />}
        </section>
      )}
    </div>
  )
}
