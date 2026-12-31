import { Download } from 'lucide-react'
import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'
import { Tarjeta } from '@/components/ui/Tarjeta'
import { useInstalacion } from '@/lib/instalacion'

export function InstalarAplicacion() {
  const { instalada, instalar } = useInstalacion()
  return (
    <Tarjeta>
      <h2 className="text-2xl font-bold">Instalar en este equipo</h2>
      {instalada ? (
        <Alert variante="exito">Ya estás usando la aplicación instalada.</Alert>
      ) : (
        <p>
          Pone un icono en el celular o la computadora para abrir la biblioteca sin buscar
          la página. Si se corta internet, podrás seguir buscando libros.
        </p>
      )}
      {!instalada && instalar && (
        <Button onClick={() => void instalar()}>
          <Download aria-hidden size={20} />
          Instalar
        </Button>
      )}
      {!instalada && !instalar && (
        <ul className="list-disc space-y-2 pl-6">
          <li>
            <strong>Celular Android o computadora:</strong> abre el menú del navegador
            (Chrome o Edge) y elige «Instalar aplicación» o «Agregar a la pantalla de
            inicio».
          </li>
          <li>
            <strong>iPhone o iPad:</strong> en Safari, toca Compartir y después «Agregar a
            inicio».
          </li>
        </ul>
      )}
    </Tarjeta>
  )
}
