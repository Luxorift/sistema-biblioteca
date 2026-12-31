import { BarraPartes, TarjetaGrafico } from '@/components/graficos'
import { TarjetaCifra } from '@/components/ui/TarjetaCifra'
import {
  calcularSituacion,
  copiasSinUbicacion,
  estadoDeLasCopias,
  faltanCopias,
} from '../calcularPanel'
import type { DatosPanel } from '../types'
import { ConvieneHacer } from './ConvieneHacer'

export function PanelHoy({ prestamos, materiales, reservas, hoy }: DatosPanel) {
  const situacion = calcularSituacion(prestamos, reservas, hoy)
  const copias = estadoDeLasCopias(materiales)
  const total = copias.reduce((suma, { valor }) => suma + valor, 0)
  const enReparacion = copias.find(({ color }) => color === 'ambar')?.valor ?? 0

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <TarjetaCifra
          titulo="Libros prestados"
          valor={situacion.prestados}
          tono="info"
          a="/prestamos?tab=devolver"
        />
        <TarjetaCifra
          titulo="Atrasados"
          valor={situacion.atrasados}
          tono={situacion.atrasados ? 'peligro' : 'exito'}
          a="/reportes"
        />
        <TarjetaCifra
          titulo="Vencen en 7 días"
          valor={situacion.porVencer}
          tono={situacion.porVencer ? 'aviso' : 'neutro'}
          a="/prestamos?tab=devolver&mostrar=por-vencer"
        />
        <TarjetaCifra
          titulo="Reservas por entregar"
          valor={situacion.reservasListas}
          a="/reservas"
        />
      </div>
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <ConvieneHacer
          situacion={situacion}
          enReparacion={enReparacion}
          sinUbicacion={copiasSinUbicacion(materiales)}
          esperandoCopia={
            faltanCopias(materiales, reservas).filter(({ esperando }) => esperando > 0)
              .length
          }
        />
        <TarjetaGrafico
          titulo="Dónde están las copias"
          descripcion={`${total.toLocaleString('es-PE')} copias de ${materiales.length.toLocaleString('es-PE')} títulos, sin contar las dadas de baja.`}
        >
          <BarraPartes partes={copias} />
        </TarjetaGrafico>
      </div>
    </div>
  )
}
