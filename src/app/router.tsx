import { createBrowserRouter } from 'react-router-dom'
import { AppShell } from '@/components/layout/AppShell'
import {
  LoginPage,
  MiCuentaPage,
  NuevaContrasenaPage,
  RecuperarContrasenaPage,
  RequireAuth,
} from '@/features/auth'
import { HomePage } from '@/features/home'
import { LoadingScreen } from '@/components/feedback/LoadingScreen'
import { ErrorPage } from './ErrorPage'
import { NotFoundPage } from './NotFoundPage'

// Mapa de toda la app. Cada ruta apunta a una página; las páginas viven en src/features/*.
export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage />, errorElement: <ErrorPage /> },
  {
    path: '/recuperar',
    element: <RecuperarContrasenaPage />,
    errorElement: <ErrorPage />,
  },
  {
    path: '/nueva-contrasena',
    element: <NuevaContrasenaPage />,
    errorElement: <ErrorPage />,
  },
  {
    // Sin cuenta: solo qué libros hay. Ver la función catalogo_publico de la base.
    path: '/catalogo',
    lazy: async () => {
      const { CatalogoPublicoPage } = await import('@/features/catalogo-publico')
      return { Component: CatalogoPublicoPage }
    },
    errorElement: <ErrorPage />,
    hydrateFallbackElement: <LoadingScreen />,
  },
  {
    // Todo lo de abajo exige sesión y perfil activo.
    element: <RequireAuth />,
    errorElement: <ErrorPage />,
    hydrateFallbackElement: <LoadingScreen />,
    children: [
      {
        element: <AppShell />,
        children: [
          { index: true, element: <HomePage /> },
          { path: 'mi-cuenta', element: <MiCuentaPage /> },

          // Módulo unificado de Materiales y Libros (búsqueda y registro)
          {
            path: 'materiales',
            lazy: async () => {
              const { MaterialesPage } =
                await import('@/features/materiales/MaterialesPage')
              return { Component: () => <MaterialesPage tabInicial="buscar" /> }
            },
          },
          {
            path: 'buscar',
            lazy: async () => {
              const { MaterialesPage } =
                await import('@/features/materiales/MaterialesPage')
              return { Component: () => <MaterialesPage tabInicial="buscar" /> }
            },
          },
          {
            path: 'agregar',
            lazy: async () => {
              const { MaterialesPage } =
                await import('@/features/materiales/MaterialesPage')
              return { Component: () => <MaterialesPage tabInicial="agregar" /> }
            },
          },

          // Mostrador unificado de Préstamos y Devoluciones
          {
            path: 'prestamos',
            lazy: async () => {
              const { PrestamosPage } = await import('@/features/prestamos/PrestamosPage')
              return { Component: () => <PrestamosPage tabInicial="devolver" /> }
            },
          },
          {
            path: 'devolver',
            lazy: async () => {
              const { PrestamosPage } = await import('@/features/prestamos/PrestamosPage')
              return { Component: () => <PrestamosPage tabInicial="devolver" /> }
            },
          },
          {
            path: 'prestar',
            lazy: async () => {
              const { PrestamosPage } = await import('@/features/prestamos/PrestamosPage')
              return { Component: () => <PrestamosPage tabInicial="prestar" /> }
            },
          },
          {
            path: 'historial',
            lazy: async () => {
              const { PrestamosPage } = await import('@/features/prestamos/PrestamosPage')
              return { Component: () => <PrestamosPage tabInicial="historial" /> }
            },
          },

          // Otros módulos del sistema
          {
            path: 'datos',
            lazy: async () => {
              const { IntercambioDatosPage } =
                await import('@/features/intercambio-datos')
              return { Component: IntercambioDatosPage }
            },
          },
          {
            path: 'panel',
            lazy: async () => {
              const { PanelPage } = await import('@/features/panel')
              return { Component: PanelPage }
            },
          },
          {
            path: 'reportes',
            lazy: async () => {
              const { ReportesPage } = await import('@/features/reportes')
              return { Component: ReportesPage }
            },
          },
          {
            path: 'credenciales',
            lazy: async () => {
              const { CredencialesPage } =
                await import('@/features/personas/CredencialesPage')
              return { Component: CredencialesPage }
            },
          },
          {
            path: 'personas',
            lazy: async () => {
              const { PersonasPage } = await import('@/features/personas/PersonasPage')
              return { Component: () => <PersonasPage /> }
            },
          },
          {
            path: 'pasar-de-grado',
            lazy: async () => {
              const { PasarDeGradoPage } =
                await import('@/features/personas/PasarDeGradoPage')
              return { Component: PasarDeGradoPage }
            },
          },
          {
            path: 'constancia',
            lazy: async () => {
              const { ConstanciaPage } =
                await import('@/features/personas/ConstanciaPage')
              return { Component: ConstanciaPage }
            },
          },
          {
            path: 'ejemplares',
            lazy: async () => {
              const { EjemplaresPage } =
                await import('@/features/ejemplares/EjemplaresPage')
              return { Component: () => <EjemplaresPage /> }
            },
          },
          {
            path: 'reservas',
            lazy: async () => {
              const { ReservasPage } = await import('@/features/reservas')
              return { Component: ReservasPage }
            },
          },
          {
            path: 'inventario',
            lazy: async () => {
              const { InventarioPage } = await import('@/features/inventario')
              return { Component: InventarioPage }
            },
          },
          {
            path: 'etiquetas',
            lazy: async () => {
              const { EtiquetasPage } = await import('@/features/etiquetas/EtiquetasPage')
              return { Component: () => <EtiquetasPage /> }
            },
          },
          {
            path: 'catalogos',
            lazy: async () => {
              const { CatalogosPage } = await import('@/features/catalogos/CatalogosPage')
              return { Component: () => <CatalogosPage /> }
            },
          },

          // Administración protegida para administradores
          {
            element: <RequireAuth roles={['admin']} />,
            children: [
              {
                path: 'reglas',
                lazy: async () => {
                  const { ReglasPrestamoPage } =
                    await import('@/features/prestamos/ReglasPrestamoPage')
                  return { Component: ReglasPrestamoPage }
                },
              },
              {
                path: 'usuarios',
                lazy: async () => {
                  const { UsuariosPage } =
                    await import('@/features/usuarios/UsuariosPage')
                  return { Component: () => <UsuariosPage /> }
                },
              },
            ],
          },
        ],
      },
    ],
  },
  { path: '*', element: <NotFoundPage /> },
])
