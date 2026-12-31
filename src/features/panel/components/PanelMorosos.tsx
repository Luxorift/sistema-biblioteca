import { CircleCheck, MessageCircle } from 'lucide-react'
import { BarrasHorizontales, Columnas, TarjetaGrafico } from '@/components/graficos'
import { BotonEnlace } from '@/components/ui/BotonEnlace'
import { SinResultados } from '@/components/ui/SinResultados'
import { TarjetaCifra } from '@/components/ui/TarjetaCifra'
import { agruparMorosos } from '@/features/reportes/calcularReportes'
import { atrasosPorSalon, porTiempoDeAtraso, quienesDebenVarios } from '../calcularPanel'
import type { DatosPanel } from '../types'

const MAXIMO_PERSONAS = 10

export function PanelMorosos({ prestamos }: DatosPanel) {
  const morosos = agruparMorosos(prestamos)
  if (!morosos.length)
    return (
      <SinResultados icono={CircleCheck} titulo="Nadie tiene libros atrasados">
        Aquí verás qué salones deben más y desde hace cuánto.
      </SinResultados>
    )

  const tiempos = porTiempoDeAtraso(morosos)
  const conVarios = quienesDebenVarios(morosos, MAXIMO_PERSONAS)
  const conCelular = morosos.filter(({ celular }) => celular).length
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <TarjetaCifra titulo="Personas que deben" valor={morosos.length} tono="peligro" />
        <TarjetaCifra
          titulo="Libros atrasados"
          valor={tiempos.reduce((suma, { valor }) => suma + valor, 0)}
          tono="peligro"
        />
        <TarjetaCifra
          titulo="Atraso más largo"
          valor={`${Math.max(...morosos.map(({ prestamos: [peor] }) => peor.diasAtraso))} días`}
        />
        <TarjetaCifra
          titulo="Con celular"
          valor={conCelular}
          detalle="Se les puede avisar por WhatsApp"
        />
      </div>
      <BotonEnlace
        to="/reportes"
        variante="primario"
        icono={MessageCircle}
        className="print:hidden"
      >
        Ver la lista, imprimirla o avisar por WhatsApp
      </BotonEnlace>
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <TarjetaGrafico
          titulo="Desde hace cuánto deben"
          descripcion="Días de atraso. Cuanto más tiempo pasa, más difícil es recuperarlos."
          tabla={{
            columnas: ['Atraso', 'Libros'],
            filas: tiempos.map(({ nombre, valor }) => [nombre, valor]),
          }}
        >
          <Columnas
            etiqueta="Libros atrasados según el tiempo de atraso"
            datos={tiempos}
            unidad={['libro', 'libros']}
            color="rojo"
          />
        </TarjetaGrafico>
        <TarjetaGrafico
          titulo="Quiénes deben varios libros"
          descripcion="Empieza por estas personas: con cada una recuperas más de uno."
          vacio={!conVarios.length && 'Cada persona debe un solo libro.'}
        >
          <BarrasHorizontales filas={conVarios} color="rojo" />
        </TarjetaGrafico>
      </div>
      <TarjetaGrafico
        titulo="Qué salones deben más"
        descripcion="Pulsa un salón para ver su lista y dársela al tutor."
      >
        <BarrasHorizontales filas={atrasosPorSalon(morosos)} color="rojo" />
      </TarjetaGrafico>
    </div>
  )
}
