import { Eye, Printer } from 'lucide-react'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Casilla } from '@/components/ui/Casilla'
import { BotonEnlace } from '@/components/ui/BotonEnlace'
import { Tarjeta } from '@/components/ui/Tarjeta'
import { CodigoQR } from '@/features/etiquetas/components/CodigoQR'
import { useCambiarConsultaPublica } from '../useReglasPrestamo'

const RUTA = '/catalogo'

// Enciende o apaga la consulta sin cuenta e imprime el cartel con su código QR.
export function ConsultaPublica({ activa }: { activa: boolean }) {
  const cambiar = useCambiarConsultaPublica()
  const direccion = `${window.location.origin}${RUTA}`
  return (
    <>
      <Tarjeta className="print:hidden">
        <h2 className="text-2xl font-bold">Consulta de libros para alumnos</h2>
        <p>
          Permite que cualquiera busque un libro desde su celular, sin cuenta. Solo
          muestra los títulos y si están disponibles: nunca quién los tiene ni datos de
          personas.
        </p>
        {cambiar.isError && (
          <Alert>No se pudo guardar. Revisa tu conexión e intenta de nuevo.</Alert>
        )}
        <Casilla
          className="font-bold"
          checked={activa}
          disabled={cambiar.isPending}
          onChange={(evento) => cambiar.mutate(evento.target.checked)}
        >
          Permitir la consulta sin cuenta
        </Casilla>
        {activa && (
          <div className="flex flex-wrap items-center gap-3">
            <Button icono={Printer} variante="secundario" onClick={() => window.print()}>
              Imprimir cartel con código QR
            </Button>
            <BotonEnlace icono={Eye} to={RUTA}>
              Ver la consulta
            </BotonEnlace>
          </div>
        )}
      </Tarjeta>
      {activa && (
        <section className="hidden space-y-8 pt-20 text-center print:block">
          <p className="text-5xl font-bold">¿Buscas un libro?</p>
          <p className="text-2xl">
            Apunta la cámara de tu celular a este código y mira qué hay en la biblioteca.
          </p>
          <div className="flex justify-center">
            <CodigoQR codigo={direccion} tamano={360} />
          </div>
          <p className="text-xl">{direccion}</p>
        </section>
      )}
    </>
  )
}
