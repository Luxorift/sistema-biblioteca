import { House } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import type { Icono } from '@/components/ui/estilos'
import { BotonEscanear } from '@/features/lector'
import { cn } from '@/lib/cn'
import { seccionDeRuta, secciones } from '@/lib/secciones'

interface Destino {
  ruta: string
  nombre: string
  icono: Icono
}

const destinos: Destino[] = [
  { ruta: '/', nombre: 'Inicio', icono: House },
  ...secciones.flatMap(({ ruta, enMenu, icono }) =>
    enMenu ? { ruta, nombre: enMenu, icono } : [],
  ),
]

// En el celular caben cuatro, dos a cada lado del botón de escanear.
const enCelular = ['/', '/prestamos', '/materiales', '/personas'].flatMap((ruta) =>
  destinos.filter((destino) => destino.ruta === ruta),
)

function useEsActual() {
  const { pathname } = useLocation()
  const actual = seccionDeRuta(pathname)?.ruta ?? pathname
  return (ruta: string) => ruta === actual
}

// Las secciones de cada día, siempre a la vista: no hace falta volver al inicio.
export function MenuPrincipal() {
  const esActual = useEsActual()
  return (
    <nav
      aria-label="Menú principal"
      className="bg-lomo-verde sticky top-0 z-10 shadow-md max-sm:hidden print:hidden"
    >
      <ul className="mx-auto flex max-w-5xl flex-wrap gap-1 px-4 py-2">
        {destinos.map(({ ruta, nombre, icono: Dibujo }) => (
          <li key={ruta}>
            <Link
              to={ruta}
              aria-current={esActual(ruta) ? 'page' : undefined}
              className={cn(
                'flex min-h-12 items-center gap-2 rounded-xl px-3 text-base font-bold transition-colors focus-visible:outline-offset-[-3px] focus-visible:outline-white xl:gap-2.5 xl:px-4 xl:text-lg',
                esActual(ruta)
                  ? 'text-lomo-verde bg-lomo-crema'
                  : 'text-white hover:bg-white/15',
              )}
            >
              <Dibujo aria-hidden size={22} />
              {nombre}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}

// En el celular va abajo, al alcance del pulgar.
export function MenuCelular() {
  const esActual = useEsActual()
  const boton = ({ ruta, nombre, icono: Dibujo }: Destino) => (
    <Link
      key={ruta}
      to={ruta}
      aria-current={esActual(ruta) ? 'page' : undefined}
      className={cn(
        'flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-bold',
        esActual(ruta) ? 'text-realce' : 'text-tinta-suave',
      )}
    >
      <span
        className={cn('grid h-8 w-14 place-items-center rounded-full', {
          'bg-suave': esActual(ruta),
        })}
      >
        <Dibujo aria-hidden size={24} />
      </span>
      {nombre}
    </Link>
  )
  return (
    <nav
      aria-label="Menú principal"
      className="border-borde fixed inset-x-0 bottom-0 z-10 grid grid-cols-5 items-end border-t bg-white px-1 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgb(0_0_0/0.12)] sm:hidden print:hidden"
    >
      {enCelular.slice(0, 2).map(boton)}
      <BotonEscanear className="-mt-5 mb-1 min-h-18 flex-col gap-1 rounded-2xl px-1 text-xs shadow-lg" />
      {enCelular.slice(2).map(boton)}
    </nav>
  )
}
