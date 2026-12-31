import { BookOpen, CircleUserRound, LogOut } from 'lucide-react'
import { useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { Alert } from '@/components/ui/Alert'
import { BotonEnlace } from '@/components/ui/BotonEnlace'
import { BotonTema } from '@/components/ui/BotonTema'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { useAuth } from '@/features/auth'
import { BotonEscanear, LectorProvider } from '@/features/lector'
import { useEnfocarAlCambiar } from '@/lib/useEnfocarAlCambiar'
import { AvisoSinConexion } from './AvisoSinConexion'
import { ContenidoPagina } from './ContenidoPagina'
import { usePrepararSinConexion } from './usePrepararSinConexion'

// Marco común de las pantallas internas: barra superior limpia y contenido centrado.
export function AppShell() {
  const { perfil, salir } = useAuth()
  usePrepararSinConexion()
  const ubicacion = useLocation()
  const contenidoRef = useEnfocarAlCambiar(ubicacion.pathname)
  const [confirmarSalida, setConfirmarSalida] = useState(false)
  const [errorSalida, setErrorSalida] = useState(false)

  const primerNombre = perfil?.nombre ? perfil.nombre.split(' ')[0] : 'Bibliotecario'

  const ejecutarCerrarSesion = async () => {
    setErrorSalida(false)
    try {
      await salir()
      setConfirmarSalida(false)
    } catch {
      setErrorSalida(true)
    }
  }

  return (
    <LectorProvider>
      <div className="bg-papel text-tinta min-h-dvh transition-colors duration-200 print:bg-white">
        <a
          href="#contenido"
          className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-10 focus:rounded-lg focus:bg-white focus:p-3"
        >
          Saltar al contenido
        </a>

        {/* Barra Superior (Header) limpia: saludo a la izquierda, controles a la derecha */}
        <header className="border-borde border-b-2 bg-white transition-colors duration-200">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-3 sm:py-4">
            {/* Parte izquierda: ícono de biblioteca y saludo claro */}
            <div className="flex items-center gap-3 sm:gap-4">
              <Link
                to="/"
                className="text-primario flex min-h-12 items-center justify-center rounded-xl transition-transform active:scale-[0.98]"
                title="Ir al inicio de la biblioteca"
                aria-label="Ir al inicio de la biblioteca"
              >
                <BookOpen aria-hidden size={36} strokeWidth={2.2} />
              </Link>

              <div className="leading-tight">
                <span className="text-tinta block text-2xl font-bold tracking-tight sm:text-3xl">
                  Hola, {primerNombre}
                </span>
                <span className="text-tinta-suave block text-base sm:text-lg">
                  ¿Qué quieres hacer hoy?
                </span>
              </div>
            </div>

            {/* Parte derecha: botón de tema, cuenta y botón rojo de Cerrar Sesión */}
            <div className="flex items-center gap-3">
              {/* En el celular queda fijo abajo, al alcance del pulgar */}
              <BotonEscanear className="max-sm:fixed max-sm:right-4 max-sm:bottom-4 max-sm:z-10 max-sm:shadow-lg" />
              <BotonTema />

              <BotonEnlace to="/mi-cuenta" aria-label="Mi cuenta y contraseña">
                <CircleUserRound aria-hidden size={20} />
                <span className="hidden sm:inline">Mi cuenta</span>
              </BotonEnlace>

              <Button
                variante="peligro-suave"
                onClick={() => setConfirmarSalida(true)}
                aria-label="Cerrar sesión en el sistema"
              >
                <LogOut aria-hidden size={20} />
                <span className="hidden sm:inline">Cerrar Sesión</span>
                <span className="sm:hidden">Salir</span>
              </Button>
            </div>
          </div>
        </header>
        <AvisoSinConexion />

        {/* Contenido centrado y equilibrado en pantallas grandes */}
        <main
          ref={contenidoRef}
          tabIndex={-1}
          id="contenido"
          className="destino-flujo mx-auto max-w-5xl px-4 py-8 max-sm:pb-24"
        >
          <ContenidoPagina>
            <Outlet />
          </ContenidoPagina>
        </main>

        {/* Modal accesible de confirmación para cerrar sesión */}
        <Dialog
          abierto={confirmarSalida}
          titulo="Cerrar sesión"
          onCerrar={() => setConfirmarSalida(false)}
        >
          <div className="space-y-6">
            {errorSalida && (
              <Alert>
                No se pudo cerrar la sesión. Revisa tu conexión e intenta de nuevo.
              </Alert>
            )}
            <div>
              <p className="text-tinta text-2xl font-bold">
                ¿Está seguro que desea cerrar sesión?
              </p>
              <p className="text-tinta-suave mt-2 text-lg">
                Tendrá que volver a escribir su correo y contraseña para acceder
                nuevamente a la biblioteca.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Button variante="peligro" onClick={ejecutarCerrarSesion}>
                <LogOut aria-hidden size={20} />
                Sí, cerrar sesión
              </Button>
              <Button variante="secundario" onClick={() => setConfirmarSalida(false)}>
                No, continuar en el sistema
              </Button>
            </div>
          </div>
        </Dialog>
      </div>
    </LectorProvider>
  )
}
