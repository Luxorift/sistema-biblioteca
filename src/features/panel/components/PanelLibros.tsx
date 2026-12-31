import { BarrasHorizontales, MapaCalor, TarjetaGrafico } from '@/components/graficos'
import { Tabla } from '@/components/ui/Tabla'
import {
  areasPorMaterial,
  conOtros,
  enRango,
  faltanCopias,
  lecturaPorGrado,
  masPedidos,
  porArea,
  sinPedir,
  usoPorArea,
} from '../calcularPanel'
import type { DatosPeriodo } from '../types'

const MAXIMO_FILAS = 10
const MAXIMO_AREAS = 6
const SIN_PRESTAMOS = 'No hubo préstamos en ese tiempo.'

export function PanelLibros({ prestamos, materiales, reservas, periodo }: DatosPeriodo) {
  const delPeriodo = enRango(prestamos, periodo)
  const vacio = !delPeriodo.length && SIN_PRESTAMOS
  const areaDe = areasPorMaterial(materiales)
  const escasos = faltanCopias(materiales, reservas)
  const quietos = sinPedir(materiales, delPeriodo)

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <TarjetaGrafico
          titulo="Los libros más pedidos"
          descripcion="Cuídalos y ten copias suficientes."
          vacio={vacio}
        >
          <BarrasHorizontales filas={masPedidos(delPeriodo, MAXIMO_FILAS)} />
        </TarjetaGrafico>
        <TarjetaGrafico
          titulo="Las áreas más pedidas"
          descripcion="Te orienta sobre qué comprar o pedir en donación."
          vacio={vacio}
        >
          <BarrasHorizontales
            filas={conOtros(porArea(delPeriodo, areaDe), MAXIMO_FILAS)}
          />
        </TarjetaGrafico>
      </div>
      <TarjetaGrafico
        titulo="Qué lee cada grado"
        descripcion="Préstamos de cada grado en las áreas más pedidas. Más oscuro es más."
        vacio={vacio}
      >
        <MapaCalor
          esquina="Grado o tipo"
          {...lecturaPorGrado(delPeriodo, areaDe, MAXIMO_AREAS)}
        />
      </TarjetaGrafico>
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <TarjetaGrafico
            titulo="Cuánto se aprovecha cada área"
            descripcion="Títulos que salieron al menos una vez, del total que tienes."
          >
            <BarrasHorizontales filas={usoPorArea(materiales, delPeriodo)} maximo={100} />
          </TarjetaGrafico>
          <TarjetaGrafico
            titulo="Libros que no alcanzan"
            descripcion="Hoy no queda ninguna copia libre. Primero, los que alguien espera."
            vacio={!escasos.length && 'Todos los títulos tienen alguna copia libre.'}
          >
            <Tabla columnas={['Título', 'Copias', 'Esperando']}>
              <tbody>
                {escasos.slice(0, MAXIMO_FILAS).map((material) => (
                  <tr key={material.id}>
                    <td className="font-bold">{material.titulo}</td>
                    <td>{material.copias}</td>
                    <td>{material.esperando}</td>
                  </tr>
                ))}
              </tbody>
            </Tabla>
            <Cuantos mostrados={MAXIMO_FILAS} total={escasos.length} />
          </TarjetaGrafico>
        </div>
        <TarjetaGrafico
          titulo="Libros que nadie pidió"
          descripcion="En el tiempo elegido. Exhíbelos, recomiéndalos o decide si siguen en el estante."
          vacio={!quietos.length && 'Todos los títulos se prestaron alguna vez.'}
        >
          <Tabla columnas={['Título', 'Copias']}>
            <tbody>
              {quietos.slice(0, MAXIMO_FILAS).map(({ id, titulo, copias }) => (
                <tr key={id}>
                  <td className="font-bold">{titulo}</td>
                  <td>{copias.length}</td>
                </tr>
              ))}
            </tbody>
          </Tabla>
          <Cuantos mostrados={MAXIMO_FILAS} total={quietos.length} />
        </TarjetaGrafico>
      </div>
    </div>
  )
}

function Cuantos({ mostrados, total }: { mostrados: number; total: number }) {
  if (total <= mostrados) return null
  return (
    <p className="text-tinta-suave">
      Se muestran {mostrados} de {total.toLocaleString('es-PE')}, los de más copias
      primero.
    </p>
  )
}
