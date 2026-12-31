import { ArrowRight, Circle, CircleCheck, X } from 'lucide-react'
import type { RefObject } from 'react'
import type { UseFormReturn } from 'react-hook-form'
import { Button } from '@/components/ui/Button'
import { Casilla } from '@/components/ui/Casilla'
import { DatePicker } from '@/components/ui/DatePicker'
import { TextField } from '@/components/ui/TextField'
import { fechaBiblioteca } from '@/lib/fechas'
import type { FormularioPrestamo } from '../schemas'
import type { CopiaDisponible, PersonaPrestataria } from '../types'

interface FormularioPrestamoProps {
  referenciaCopias?: RefObject<HTMLElement | null>
  referenciaFechas?: RefObject<HTMLElement | null>
  onInvalido?: () => void
  formulario: UseFormReturn<FormularioPrestamo>
  copias: CopiaDisponible[]
  copiasSeleccionadas: CopiaDisponible[]
  personaSeleccionada: PersonaPrestataria | null
  onAlternarCopia: (copia: CopiaDisponible) => void
  onQuitarMaterial: () => void
  onQuitarPersona: () => void
  onEnviar: (datos: FormularioPrestamo) => void
  guardando: boolean
}
export function FormularioPrestamo({
  referenciaCopias,
  referenciaFechas,
  onInvalido,
  formulario,
  copias,
  copiasSeleccionadas,
  personaSeleccionada,
  onAlternarCopia,
  onQuitarMaterial,
  onQuitarPersona,
  onEnviar,
  guardando,
}: FormularioPrestamoProps) {
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = formulario
  const tieneFechaLimite = watch('tieneFechaLimite')
  const cantidad = watch('cantidad')
  const seleccionados = new Set(copiasSeleccionadas.map((copia) => copia.id))
  return (
    <form noValidate onSubmit={handleSubmit(onEnviar, onInvalido)} className="space-y-6">
      <section
        ref={referenciaCopias}
        tabIndex={-1}
        className="destino-flujo space-y-3"
        aria-label="Elegir copias"
      >
        <h2 className="text-xl font-bold">3. Elige las copias</h2>
        <p className="text-tinta-suave">
          Primero indica cuántas copias entregarás y después marca sus códigos. Al
          completar la cantidad pasarás a las fechas.
        </p>
        <div className="flex flex-wrap items-end gap-4">
          <div className="w-full max-w-xs">
            <TextField
              label="Cantidad de copias a prestar"
              type="number"
              min="1"
              max={copias.length || 1}
              error={errors.cantidad?.message}
              {...register('cantidad', { setValueAs: (valor) => Number(valor) })}
            />
          </div>
          <p className="text-tinta-suave">
            Disponibles: {copias.length}. Seleccionadas: {copiasSeleccionadas.length} de{' '}
            {cantidad}.
          </p>
          <Button icono={X} variante="peligro-suave" onClick={onQuitarMaterial}>
            Quitar material y copias
          </Button>
        </div>
        <div className="grid gap-2">
          {copias.map((copia) => (
            <Button
              key={copia.id}
              variante={seleccionados.has(copia.id) ? 'primario' : 'secundario'}
              icono={seleccionados.has(copia.id) ? CircleCheck : Circle}
              aria-pressed={seleccionados.has(copia.id)}
              className="justify-start text-left"
              onClick={() => onAlternarCopia(copia)}
            >
              {seleccionados.has(copia.id) ? 'Seleccionada: ' : 'Elegir: '}
              {copia.codigo} · {copia.titulo}
              {` · ${copia.ubicacion ?? 'Ubicación pendiente de asignar'}`}
            </Button>
          ))}
        </div>
        {errors.ejemplarIds && (
          <p className="text-alerta font-bold">{errors.ejemplarIds.message}</p>
        )}
      </section>
      <section className="border-borde space-y-3 border-t pt-5">
        <h2 className="text-xl font-bold">Persona del préstamo</h2>
        {personaSeleccionada ? (
          <div className="bg-papel flex flex-wrap items-center justify-between gap-3 rounded-xl p-4">
            <p>
              <strong>{personaSeleccionada.nombreCompleto}</strong> · DNI{' '}
              {personaSeleccionada.dni}
            </p>
            <Button icono={X} variante="peligro-suave" onClick={onQuitarPersona}>
              Quitar selección
            </Button>
          </div>
        ) : (
          <p className="text-tinta-suave">Elige una persona desde la tabla de arriba.</p>
        )}
        {errors.personaId && (
          <p className="text-alerta font-bold">{errors.personaId.message}</p>
        )}
      </section>
      <section
        ref={referenciaFechas}
        tabIndex={-1}
        className="destino-flujo border-borde space-y-4 border-t pt-5"
        aria-label="Fechas y revisión"
      >
        <h2 className="text-xl font-bold">4. Fechas y revisión</h2>
        <DatePicker
          label="Fecha de préstamo"
          max={fechaBiblioteca()}
          value={watch('fechaPrestamo')}
          onChange={(valor) =>
            formulario.setValue('fechaPrestamo', valor, { shouldValidate: true })
          }
          error={errors.fechaPrestamo?.message}
        />
        <Casilla {...register('tieneFechaLimite')}>
          Este préstamo tiene fecha límite
        </Casilla>
        {tieneFechaLimite ? (
          <DatePicker
            label="Fecha límite"
            min={watch('fechaPrestamo')}
            value={watch('fechaLimite')}
            onChange={(valor) =>
              formulario.setValue('fechaLimite', valor, { shouldValidate: true })
            }
            error={errors.fechaLimite?.message}
          />
        ) : (
          <p className="text-tinta-suave">
            Sin fecha límite. Podrás registrar la devolución cuando la copia regrese.
          </p>
        )}
      </section>
      <Button type="submit" icono={ArrowRight} disabled={guardando}>
        {guardando ? 'Registrando…' : 'Revisar préstamo'}
      </Button>
    </form>
  )
}
