import {
  BarraPartes,
  BarrasHorizontales,
  Columnas,
  Lineas,
  TarjetaGrafico,
} from '@/components/graficos'
import { SinResultados } from '@/components/ui/SinResultados'
import { TarjetaCifra } from '@/components/ui/TarjetaCifra'
import {
  compararAnios,
  comoSeDevuelve,
  enRango,
  porDiaDeLaSemana,
  porLector,
  resumirPrestamos,
} from '../calcularPanel'
import { contarEnElTiempo, nombresDeMeses } from '../periodos'
import type { DatosPeriodo } from '../types'

const unidad: [string, string] = ['préstamo', 'préstamos']

function comparar(ahora: number, antes: number, nombre: string): string {
  const diferencia = ahora - antes
  if (!diferencia) return `Igual que ${nombre}`
  return `${Math.abs(diferencia)} ${diferencia > 0 ? 'más' : 'menos'} que ${nombre}`
}

export function PanelPrestamos({ prestamos, periodo, hoy }: DatosPeriodo) {
  const delPeriodo = enRango(prestamos, periodo)
  if (!delPeriodo.length)
    return (
      <SinResultados titulo="No hubo préstamos en ese tiempo">
        Elige otro tiempo arriba para ver sus gráficos.
      </SinResultados>
    )

  const resumen = resumirPrestamos(delPeriodo)
  const antes = periodo.anterior && {
    ...resumirPrestamos(enRango(prestamos, periodo.anterior)),
    nombre: periodo.anterior.nombre,
  }
  const { cada, datos } = contarEnElTiempo(
    delPeriodo.map(({ fechaPrestamo }) => fechaPrestamo),
    periodo,
  )
  const devoluciones = comoSeDevuelve(delPeriodo)
  const semana = porDiaDeLaSemana(delPeriodo)
  const anios = compararAnios(prestamos, hoy)

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <TarjetaCifra
          titulo="Préstamos"
          valor={resumen.prestamos}
          detalle={
            antes?.prestamos
              ? comparar(resumen.prestamos, antes.prestamos, antes.nombre)
              : undefined
          }
        />
        <TarjetaCifra
          titulo="Personas atendidas"
          valor={resumen.personas}
          detalle={
            antes?.prestamos
              ? comparar(resumen.personas, antes.personas, antes.nombre)
              : undefined
          }
        />
        <TarjetaCifra
          titulo="Devueltos a tiempo"
          valor={
            resumen.porcentajeATiempo === null ? '—' : `${resumen.porcentajeATiempo} %`
          }
          detalle="De los ya devueltos con fecha límite"
        />
        <TarjetaCifra
          titulo="Días con el libro"
          valor={resumen.diasPromedio ?? '—'}
          detalle="En promedio, hasta devolverlo"
        />
      </div>
      <TarjetaGrafico
        titulo={`Préstamos por ${cada}`}
        descripcion="Las épocas de más y menos movimiento."
        tabla={{
          columnas: [cada[0].toUpperCase() + cada.slice(1), 'Préstamos'],
          filas: datos.map(({ nombre, valor }) => [nombre, valor]),
        }}
      >
        <Columnas etiqueta={`Préstamos por ${cada}`} datos={datos} unidad={unidad} />
      </TarjetaGrafico>
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <TarjetaGrafico
          titulo="Cómo se devuelven los libros"
          descripcion="Todos los préstamos con fecha límite. Si crecen los atrasos, conviene avisar antes."
          vacio={
            !devoluciones.some(({ valor }) => valor) &&
            'Ningún préstamo de ese tiempo tiene fecha límite.'
          }
        >
          <BarraPartes partes={devoluciones} />
        </TarjetaGrafico>
        <TarjetaGrafico
          titulo="Qué días hay más movimiento"
          descripcion="Para saber cuándo hace falta más ayuda en el mostrador."
          tabla={{
            columnas: ['Día', 'Préstamos'],
            filas: semana.map(({ nombre, valor }) => [nombre, valor]),
          }}
        >
          <Columnas
            etiqueta="Préstamos por día de la semana"
            datos={semana}
            unidad={unidad}
          />
        </TarjetaGrafico>
      </div>
      <TarjetaGrafico
        titulo="Quiénes llevan libros"
        descripcion="Préstamos por grado. Al final, docentes y quienes no tienen grado anotado."
      >
        <BarrasHorizontales filas={porLector(delPeriodo)} />
      </TarjetaGrafico>
      {anios.hayConQueComparar && (
        <TarjetaGrafico
          titulo={`${anios.anio} frente a ${anios.anio - 1}`}
          descripcion="Préstamos de cada mes en los dos años, sin importar el tiempo elegido arriba."
          tabla={{
            columnas: ['Mes', String(anios.anio), String(anios.anio - 1)],
            filas: nombresDeMeses.map(({ nombre }, mes) => [
              nombre,
              anios.este[mes] ?? '—',
              anios.pasado[mes] ?? '—',
            ]),
          }}
        >
          <Lineas
            etiqueta={`Préstamos por mes de ${anios.anio} y ${anios.anio - 1}`}
            puntos={nombresDeMeses}
            series={[
              { nombre: String(anios.anio), color: 'verde', valores: anios.este },
              { nombre: String(anios.anio - 1), color: 'gris', valores: anios.pasado },
            ]}
          />
        </TarjetaGrafico>
      )}
    </div>
  )
}
