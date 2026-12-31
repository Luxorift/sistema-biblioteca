import { BookOpen, CircleUserRound, LogOut } from 'lucide-react'
import { useState } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { Alert } from '@/components/ui/Alert'
import { BotonEnlace } from '@/components/ui/BotonEnlace'
import { BotonTema } from '@/components/ui/BotonTema'
import { Button } from '@/components/ui/Button'
import { Dialog } from '@/components/ui/Dialog'
import { botonCabecera } from '@/components/ui/estilos'
import { useAuth } from '@/features/auth'
import { BotonEscanear, LectorProvider } from '@/features/lector'
import { useEnfocarAlCambiar } from '@/lib/useEnfocarAlCambiar'
import { AvisoSinConexion } from './AvisoSinConexion'
import { AvisoVersionNueva } from './AvisoVersionNueva'
import { ContenidoPagina } from './ContenidoPagina'
import { MenuCelular, MenuPrincipal } from './MenuPrincipal'
import { usePrepararSinConexion } from './usePrepararSinConexion'

// Marco común de las pantallas internas: barra superior, menú y contenido centrado.
export function AppShell() {
  const { perfil, salir } = useAuth()
  usePrepararSinConexion()
  const ubicacion = useLocation()
  const contenidoRef = useEnfocarAlCambiar(ubicacion.pathname)
  const [confirmarSalida, setConfirmarSalida] = useState(false)
  const [errorSalida, setErrorSalida] = useState(false)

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

        <header className="border-borde border-b bg-white">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
            <Link
              to="/"
              className="flex min-h-12 min-w-0 items-center gap-3 rounded-xl"
              title="Ir al inicio de la biblioteca"
              aria-label="Ir al inicio de la biblioteca"
            >
              <span className="bg-lomo-verde grid size-12 shrink-0 place-items-center rounded-xl text-white">
                <BookOpen aria-hidden size={28} strokeWidth={2.2} />
              </span>
              <span className="min-w-0 leading-tight max-sm:hidden">
                <span className="font-titulo block text-2xl font-bold">Biblioteca</span>
                <span className="text-tinta-suave block truncate">
                  {perfil?.nombre ?? 'Sistema escolar'}
                </span>
              </span>
            </Link>

            <div className="flex items-center gap-2 sm:gap-3">
              <BotonEscanear className="max-sm:hidden" />
              <BotonTema />
              <BotonEnlace
                to="/mi-cuenta"
                icono={CircleUserRound}
                className={botonCabecera}
                aria-label="Mi cuenta y contraseña"
              >
                Mi cuenta
              </BotonEnlace>
              <Button
                variante="peligro-suave"
                icono={LogOut}
                onClick={() => setConfirmarSalida(true)}
                className={botonCabecera}
                aria-label="Cerrar sesión en el sistema"
              >
                <span className="hidden md:inline">Cerrar sesión</span>
                <span className="md:hidden">Salir</span>
              </Button>
            </div>
          </div>
        </header>
        <MenuPrincipal />
        <AvisoSinConexion />
        <AvisoVersionNueva />

        {/* Contenido centrado y equilibrado en pantallas grandes */}
        <main
          ref={contenidoRef}
          tabIndex={-1}
          id="contenido"
          className="destino-flujo mx-auto max-w-5xl px-4 py-8 max-sm:pb-32"
        >
          <ContenidoPagina>
            <Outlet />
          </ContenidoPagina>
        </main>
        <MenuCelular />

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
                ¿Seguro que quieres cerrar sesión?
              </p>
              <p className="text-tinta-suave mt-2 text-lg">
                Tendrás que volver a escribir tu correo y tu contraseña para entrar a la
                biblioteca.
              </p>
            </div>

            <div className="flex flex-wrap gap-3">
              <Button variante="peligro" icono={LogOut} onClick={ejecutarCerrarSesion}>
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
