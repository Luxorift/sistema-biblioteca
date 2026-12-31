import { useEffect, useRef, type ReactNode } from 'react'
import { Alert } from '@/components/ui/Alert'
import { FichaCopia } from '@/features/ejemplares/components/FichaCopia'
import type { CopiaConsultada } from '@/features/ejemplares/types'
import { useConsultarCopia } from '@/features/ejemplares/useEjemplares'
import { FichaPersona } from '@/features/personas/components/FichaPersona'
import type { PersonaCredencial } from '@/features/personas/types'
import { useConsultarCredencial } from '@/features/personas/usePersonas'
import { irAlPaso } from '@/lib/guiarNavegacion'
import type { CodigoBiblioteca } from '../identificarCodigo'
import { useIniciarPrestamo } from '../useIniciarPrestamo'

interface ResultadoEscaneoProps {
  codigo: CodigoBiblioteca
  /** Lo escaneado justo antes: con un libro y una persona ya se puede prestar. */
  persona?: PersonaCredencial
  copia?: CopiaConsultada
}

export function ResultadoEscaneo({ codigo, ...pareja }: ResultadoEscaneoProps) {
  return codigo.tipo === 'persona' ? (
    <ResultadoPersona codigo={codigo.codigo} copia={pareja.copia} />
  ) : (
    <ResultadoCopia codigo={codigo.codigo} persona={pareja.persona} />
  )
}

function ResultadoPersona({
  codigo,
  copia,
}: {
  codigo: string
  copia?: CopiaConsultada
}) {
  const iniciarPrestamo = useIniciarPrestamo()
  const consulta = useConsultarCredencial(codigo)
  return (
    <Resultado
      consulta={consulta}
      inexistente="No existe una persona con ese código. Revisa la credencial."
    >
      {consulta.data && (
        <FichaPersona
          credencial={consulta.data}
          textoPrestar={copia ? `Prestarle ${copia.codigo}` : 'Prestar a esta persona'}
          onPrestar={(persona) => iniciarPrestamo({ persona, copia })}
        />
      )}
    </Resultado>
  )
}

function ResultadoCopia({
  codigo,
  persona,
}: {
  codigo: string
  persona?: PersonaCredencial
}) {
  const iniciarPrestamo = useIniciarPrestamo()
  const consulta = useConsultarCopia(codigo)
  return (
    <Resultado
      consulta={consulta}
      inexistente="No existe un libro con ese código. Revisa la etiqueta."
    >
      {consulta.data && (
        <FichaCopia
          copia={consulta.data}
          textoPrestar={
            persona
              ? `Prestar a ${persona.nombres} ${persona.apellidoPaterno}`
              : 'Prestar este libro'
          }
          onPrestar={(copia) => iniciarPrestamo({ persona, copia })}
        />
      )}
    </Resultado>
  )
}

interface ResultadoProps {
  consulta: {
    isFetching: boolean
    isPaused: boolean
    isError: boolean
    isSuccess: boolean
    data?: unknown
  }
  inexistente: string
  children: ReactNode
}

function Resultado({ consulta, inexistente, children }: ResultadoProps) {
  const referencia = useRef<HTMLElement>(null)
  const enfocado = useRef(false)
  const { isFetching, isPaused, isError, isSuccess, data } = consulta

  // Lleva al resultado una sola vez: no al actualizar datos en segundo plano.
  useEffect(() => {
    if (isFetching || enfocado.current) return
    enfocado.current = true
    irAlPaso(referencia)
  }, [isFetching])

  return (
    <section
      ref={referencia}
      tabIndex={-1}
      className="destino-flujo"
      aria-label="Resultado del escaneo"
      aria-live="polite"
    >
      {isFetching && !data && <p role="status">Consultando el código…</p>}
      {(isError || (isPaused && !data)) && (
        <Alert>
          No se pudo consultar el código. Revisa la conexión e intenta de nuevo.
        </Alert>
      )}
      {isSuccess && !isFetching && !data && <Alert>{inexistente}</Alert>}
      {!isError && children}
    </section>
  )
}
