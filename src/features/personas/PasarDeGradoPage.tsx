import { ArrowRight, ChartColumn, Check } from 'lucide-react'
import { useRef, useState } from 'react'
import { IndicadorCarga } from '@/components/feedback'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { EncabezadoPagina } from '@/components/ui/EncabezadoPagina'
import { BotonEnlace } from '@/components/ui/BotonEnlace'
import { Select } from '@/components/ui/Select'
import { SinResultados } from '@/components/ui/SinResultados'
import { Tabla } from '@/components/ui/Tabla'
import { fechaBiblioteca, formatearFecha } from '@/lib/fechas'
import { irAlPaso } from '@/lib/guiarNavegacion'
import { grados, nombreGrado, ULTIMO_DE_PRIMARIA, ULTIMO_GRADO } from '@/lib/salon'
import type { CambioGrado, ResultadoPase } from './types'
import { useAlumnosPorGrado, usePasarDeGrado } from './usePersonas'

type Decision = 'pasar' | 'egresar' | 'igual'

const alumnos = (cantidad: number) =>
  `${cantidad} ${cantidad === 1 ? 'alumno' : 'alumnos'}`

// Una vez al año: todos avanzan un grado y los del último dejan la escuela.
export function PasarDeGradoPage() {
  const mensajeRef = useRef<HTMLElement>(null)
  const consulta = useAlumnosPorGrado()
  const pasar = usePasarDeGrado()
  const [decisiones, setDecisiones] = useState<Record<number, Decision>>({})
  const [confirmar, setConfirmar] = useState(false)
  const [resultado, setResultado] = useState<ResultadoPase | null>(null)

  const porGrado = consulta.data?.porGrado ?? new Map<number, number>()
  const conAlumnos = grados.filter((grado) => porGrado.has(grado))
  // Egresa el último grado de la escuela: no todas tienen secundaria.
  const egresa = (grado: number) =>
    grado === ULTIMO_GRADO ||
    (grado === ULTIMO_DE_PRIMARIA && grado === conAlumnos.at(-1))
  const decisionDe = (grado: number): Decision =>
    decisiones[grado] ?? (egresa(grado) ? 'egresar' : 'pasar')
  const cambios: CambioGrado[] = conAlumnos
    .filter((grado) => decisionDe(grado) !== 'igual')
    .map((grado) => ({
      origen: grado,
      destino: decisionDe(grado) === 'egresar' ? null : grado + 1,
    }))
  const sumar = (egresan: boolean) =>
    cambios
      .filter(({ destino }) => (destino === null) === egresan)
      .reduce((suma, { origen }) => suma + (porGrado.get(origen) ?? 0), 0)
  const ultimoPase = consulta.data?.ultimoPase
  const yaSeHizo =
    ultimoPase &&
    fechaBiblioteca(ultimoPase).slice(0, 4) === fechaBiblioteca().slice(0, 4)

  const guardar = async () => {
    try {
      setResultado(await pasar.mutateAsync(cambios))
      setDecisiones({})
    } catch {
      // El error se muestra junto al resultado.
    } finally {
      setConfirmar(false)
      irAlPaso(mensajeRef)
    }
  }

  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Pasar de grado"
        descripcion="Al empezar el año escolar, avanza a todos los alumnos de una sola vez."
        volverA="/personas"
        textoVolver="Volver a personas"
      />
      <section
        ref={mensajeRef}
        tabIndex={-1}
        className="destino-flujo space-y-3"
        aria-label="Resultado del pase de grado"
      >
        {pasar.isError && (
          <Alert>
            No se pudo pasar de grado y no se cambió a nadie. Revisa tu conexión e intenta
            de nuevo.
          </Alert>
        )}
        {resultado && (
          <Alert variante="exito">
            Listo: {alumnos(resultado.cambiadas)} con su nuevo grado y{' '}
            {alumnos(resultado.egresadas)} del último grado como inactivos.
          </Alert>
        )}
        {resultado && resultado.deudoras > 0 && (
          <Alert>
            {alumnos(resultado.deudoras)} del último grado{' '}
            {resultado.deudoras === 1 ? 'sigue activo' : 'siguen activos'} porque todavía{' '}
            {resultado.deudoras === 1 ? 'debe' : 'deben'} libros.
            <BotonEnlace icono={ChartColumn} to="/reportes" className="mt-3 flex w-fit">
              Ver quiénes deben
            </BotonEnlace>
          </Alert>
        )}
      </section>
      {consulta.isLoading && <IndicadorCarga mensaje="Contando a los alumnos…" />}
      {consulta.isError && (
        <Alert>No se pudo contar a los alumnos. Recarga la página.</Alert>
      )}
      {consulta.isSuccess && !conAlumnos.length && (
        <SinResultados titulo="Todavía no hay alumnos con grado">
          Escribe el grado y la sección al registrar o editar a cada alumno.
        </SinResultados>
      )}
      {conAlumnos.length > 0 && (
        <>
          {ultimoPase && (
            <p className="text-tinta-suave">
              La última vez se hizo el {formatearFecha(fechaBiblioteca(ultimoPase))}.
            </p>
          )}
          <Tabla
            columnas={['Grado actual', 'Alumnos activos', 'Qué hacer']}
            anchoMinimo="min-w-160"
          >
            <tbody>
              {conAlumnos.map((grado) => (
                <tr key={grado}>
                  <td className="font-bold">{nombreGrado(grado)}</td>
                  <td>{porGrado.get(grado)}</td>
                  <td>
                    <Select
                      label={`Qué hacer con ${nombreGrado(grado)}`}
                      value={decisionDe(grado)}
                      onChange={(evento) =>
                        setDecisiones({
                          ...decisiones,
                          [grado]: evento.target.value as Decision,
                        })
                      }
                    >
                      {grado < ULTIMO_GRADO && (
                        <option value="pasar">Pasar a {nombreGrado(grado + 1)}</option>
                      )}
                      <option value="egresar">Terminaron: dejarlos inactivos</option>
                      <option value="igual">No cambiar</option>
                    </Select>
                  </td>
                </tr>
              ))}
            </tbody>
          </Tabla>
          <p className="text-tinta-suave">
            La sección no cambia. Si un alumno repite de grado o cambia de sección,
            corrígelo después en Personas. Quien termina la escuela conserva su historial.
          </p>
          <Button
            icono={ArrowRight}
            disabled={!cambios.length}
            onClick={() => setConfirmar(true)}
          >
            Revisar y pasar de grado
          </Button>
        </>
      )}
      <Dialog
        abierto={confirmar}
        titulo="Confirmar pase de grado"
        onCerrar={() => setConfirmar(false)}
      >
        <div className="space-y-5">
          {yaSeHizo && (
            <Alert>
              Este año ya se pasó de grado el{' '}
              {formatearFecha(fechaBiblioteca(ultimoPase))}. Si continúas, los alumnos
              avanzarán otra vez.
            </Alert>
          )}
          <p>
            Vas a pasar de grado a <strong>{alumnos(sumar(false))}</strong> y a dejar
            inactivos a <strong>{alumnos(sumar(true))}</strong> que terminaron. No hay un
            botón para deshacerlo.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button
              icono={Check}
              disabled={pasar.isPending}
              onClick={() => void guardar()}
            >
              {pasar.isPending ? 'Guardando…' : 'Sí, pasar de grado'}
            </Button>
            <Button variante="secundario" onClick={() => setConfirmar(false)}>
              Seguir revisando
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  )
}
