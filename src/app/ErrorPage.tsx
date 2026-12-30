import { Alert } from '@/components/ui/Alert'
import { Button } from '@/components/ui/Button'

// Se muestra si una pantalla no se pudo descargar o falló. Es habitual tras publicar una
// versión nueva: la pestaña abierta busca archivos que ya no existen y basta recargar.
export function ErrorPage() {
  return (
    <main className="mx-auto grid min-h-dvh max-w-xl content-center gap-6 p-6">
      <h1 className="text-3xl font-bold">No se pudo abrir esta pantalla</h1>
      <Alert>
        Puede que el sistema se haya actualizado o que se haya cortado la conexión.
      </Alert>
      <p className="text-tinta-suave text-xl">
        Los datos ya guardados no se pierden. Pulsa el botón para volver a cargarla.
      </p>
      <div className="flex flex-wrap gap-3">
        <Button onClick={() => window.location.reload()}>Volver a cargar</Button>
        <Button variante="secundario" onClick={() => window.location.assign('/')}>
          Ir al inicio
        </Button>
      </div>
    </main>
  )
}
