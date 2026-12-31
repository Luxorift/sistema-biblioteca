import { Printer } from 'lucide-react'
import { useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { IndicadorCarga } from '@/components/feedback'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { EncabezadoPagina } from '@/components/ui/EncabezadoPagina'
import { Tarjeta } from '@/components/ui/Tarjeta'
import { TextField } from '@/components/ui/TextField'
import { useAuth } from '@/features/auth'
import { useIniciarPrestamo } from '@/features/lector/useIniciarPrestamo'
import { irAlPaso } from '@/lib/guiarNavegacion'
import { ConstanciaImprimible } from './components/ConstanciaImprimible'
import { ElegirPersona } from './components/ElegirPersona'
import { FichaPersona } from './components/FichaPersona'
import { useConsultarCredencial } from './usePersonas'

const CLAVE_ESCUELA = 'nombre-escuela'

// Certifica que alguien no debe libros: se pide en la matrícula, un traslado o al egresar.
export function ConstanciaPage() {
  const resultadoRef = useRef<HTMLElement>(null)
  const { perfil } = useAuth()
  const iniciarPrestamo = useIniciarPrestamo()
  const [parametros, setParametros] = useSearchParams()
  const codigo = parametros.get('codigo') ?? ''
  const [escuela, setEscuela] = useState(() => localStorage.getItem(CLAVE_ESCUELA) ?? '')
  const consulta = useConsultarCredencial(codigo)

  const elegir = (nuevo: string) => {
    setParametros({ codigo: nuevo }, { replace: true })
    irAlPaso(resultadoRef)
  }
  return (
    <div className="space-y-6">
      <EncabezadoPagina
        titulo="Constancia de no adeudo"
        descripcion="Imprime un documento que certifica que una persona no debe materiales."
        volverA="/personas"
        textoVolver="Volver a personas"
      />
      <Tarjeta className="print:hidden">
        <h2 className="text-2xl font-bold">1. Elige a la persona</h2>
        <ElegirPersona onElegir={elegir} />
      </Tarjeta>
      <section
        ref={resultadoRef}
        tabIndex={-1}
        className="destino-flujo space-y-5"
        aria-label="Constancia"
      >
        {codigo && consulta.isLoading && (
          <IndicadorCarga mensaje="Revisando sus préstamos…" />
        )}
        {(consulta.isError || consulta.isPaused) && (
          <Alert>
            No se pudo revisar si debe materiales. Sin esa revisión no se puede dar la
            constancia.
          </Alert>
        )}
        {codigo && consulta.isSuccess && !consulta.data && (
          <Alert>No existe una persona con ese código. Revisa la credencial.</Alert>
        )}
        {!consulta.isError && consulta.data && consulta.data.pendientes > 0 && (
          <>
            <Alert>
              Todavía no se puede dar la constancia: tiene materiales por devolver.
            </Alert>
            <Tarjeta>
              <FichaPersona
                credencial={consulta.data}
                textoPrestar="Prestar a esta persona"
                onPrestar={(persona) => iniciarPrestamo({ persona })}
              />
            </Tarjeta>
          </>
        )}
        {!consulta.isError && !consulta.isPaused && consulta.data?.pendientes === 0 && (
          <>
            <Tarjeta className="print:hidden">
              <h2 className="text-2xl font-bold">2. Revisa e imprime</h2>
              <TextField
                label="Nombre de la escuela"
                placeholder="Por ejemplo: I.E. 1234 José Olaya"
                value={escuela}
                onChange={(evento) => {
                  setEscuela(evento.target.value)
                  localStorage.setItem(CLAVE_ESCUELA, evento.target.value)
                }}
              />
              <p className="text-tinta-suave">
                Se recuerda en este equipo para las próximas constancias.
              </p>
              <Button onClick={() => window.print()}>
                <Printer aria-hidden size={20} />
                Imprimir constancia
              </Button>
            </Tarjeta>
            <ConstanciaImprimible
              persona={consulta.data.persona}
              escuela={escuela.trim()}
              responsable={perfil?.nombre ?? ''}
            />
          </>
        )}
      </section>
    </div>
  )
}
