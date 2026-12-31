import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { AuthContext, type AuthContextValue } from '@/features/auth/AuthContext'
import { MiCuentaPage } from '@/features/auth/MiCuentaPage'
import { NuevaContrasenaPage } from '@/features/auth/NuevaContrasenaPage'
import { RequireAuth } from '@/features/auth/RequireAuth'
import { DevolverPage } from '@/features/devoluciones/DevolverPage'
import { ImportarPersonas } from '@/features/intercambio-datos/components/ImportarPersonas'
import { EditarPersonaDialog } from '@/features/personas/components/EditarPersonaDialog'
import type { Persona } from '@/features/personas/types'
import { HistorialPrestamosPage } from '@/features/prestamos/HistorialPrestamosPage'
import { PrestarPage } from '@/features/prestamos/PrestarPage'
import { ReglasPrestamoPage } from '@/features/prestamos/ReglasPrestamoPage'
import type { PrestamoHistorico } from '@/features/prestamos'
import { agruparMorosos, resumirPeriodo } from '@/features/reportes/calcularReportes'
import { fechaBiblioteca, sumarDias } from '@/lib/fechas'

// Se simula solo Supabase: así se comprueba también lo que cada api.ts le envía.
const remoto = vi.hoisted(() => ({
  tablas: {} as Record<string, unknown[]>,
  errores: {} as Record<string, { code: string; message: string }>,
  cambios: [] as { tabla: string; accion: string; datos?: unknown }[],
  rpc: vi.fn(),
  auth: { signInWithPassword: vi.fn(), updateUser: vi.fn() },
}))
vi.mock('@/lib/supabase', () => {
  const consulta = (tabla: string) => {
    let accion = 'leer'
    let unica = false
    const resolver = () => {
      const error = remoto.errores[`${accion} ${tabla}`] ?? null
      const filas = remoto.tablas[tabla] ?? []
      return { data: unica ? filas[0] : filas, count: filas.length, error }
    }
    const cambio = (nombre: string) => (datos?: unknown) => {
      accion = nombre
      remoto.cambios.push({ tabla, accion, datos })
      return cadena
    }
    const cadena: Record<string, unknown> = {
      insert: cambio('crear'),
      update: cambio('cambiar'),
      delete: cambio('borrar'),
      single: () => {
        unica = true
        return cadena
      },
      then: (listo: (valor: unknown) => unknown) =>
        Promise.resolve(resolver()).then(listo),
    }
    for (const metodo of ['select', 'eq', 'is', 'in', 'order', 'range'])
      cadena[metodo] = () => cadena
    return cadena
  }
  return { supabase: { from: consulta, rpc: remoto.rpc, auth: remoto.auth } }
})

const hoy = fechaBiblioteca()
const prestamo = (cambios: Partial<PrestamoHistorico> = {}): PrestamoHistorico => ({
  id: 1,
  materialId: 1,
  personaId: 1,
  codigo: 'BIB-000001',
  titulo: 'Paco Yunque',
  persona: 'Pérez, Ana',
  dni: '12345678',
  tipoPersona: 'Alumno',
  grado: null,
  seccion: null,
  celular: null,
  fechaPrestamo: hoy,
  fechaLimite: null,
  fechaDevolucion: null,
  estaAtrasado: false,
  diasAtraso: 0,
  anulado: false,
  motivoAnulacion: null,
  ...cambios,
})

function montar(elemento: React.ReactNode, auth: Partial<AuthContextValue> = {}) {
  const valor = {
    session: { user: { id: 'u', email: 'ana@example.test' } },
    perfil: { id: 'u', nombre: 'Ana', rol: 'admin', activo: true },
    cargando: false,
    errorConexion: false,
    recuperando: false,
    terminarRecuperacion: vi.fn(),
    salir: vi.fn(),
    ...auth,
  } as unknown as AuthContextValue
  render(
    <AuthContext.Provider value={valor}>
      <QueryClientProvider
        client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
      >
        <MemoryRouter>{elemento}</MemoryRouter>
      </QueryClientProvider>
    </AuthContext.Provider>,
  )
  return valor
}

beforeEach(() => {
  remoto.tablas = {
    prestamos: [
      {
        id: 7,
        ejemplar_id: 1,
        persona_id: 1,
        fecha_prestamo: `${sumarDias(hoy, -20)}T12:00:00-05:00`,
        fecha_limite: sumarDias(hoy, -3),
        fecha_devolucion: null,
        anulado_en: null,
        motivo_anulacion: null,
      },
    ],
    ejemplares: [{ id: 1, codigo: 'BIB-000001', material_id: 1, estado: 'disponible' }],
    materiales: [{ id: 1, titulo: 'Paco Yunque', tipo_material_id: 1 }],
    personas: [
      {
        id: 1,
        tipo_persona_id: 1,
        nombres: 'Ana',
        apellido_paterno: 'Pérez',
        apellido_materno: null,
        dni: '12345678',
        activo: true,
      },
    ],
    tipos_persona: [{ id: 1, nombre: 'Alumno' }],
    tipos_material: [{ id: 1, nombre: 'Libro' }],
    ajustes_prestamo: [{ id: true, maximo_por_persona: null, bloquear_atrasados: false }],
  }
  remoto.errores = {}
  remoto.cambios = []
  remoto.rpc.mockResolvedValue({ data: null, error: null })
  remoto.auth.signInWithPassword.mockResolvedValue({ error: null })
  remoto.auth.updateUser.mockResolvedValue({ error: null })
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function () {
    this.open = false
  }
})
afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

async function escribirContrasenas(
  actual: string | null,
  nueva: string,
  repetida: string,
) {
  const usuario = userEvent.setup()
  if (actual) await usuario.type(screen.getByLabelText('Contraseña actual'), actual)
  await usuario.type(screen.getByLabelText(/^Contraseña nueva/), nueva)
  await usuario.type(screen.getByLabelText('Repite la contraseña nueva'), repetida)
  await usuario.click(screen.getByRole('button', { name: 'Guardar contraseña' }))
}

it('cambiar la contraseña comprueba primero la actual y que ambas coincidan', async () => {
  montar(<MiCuentaPage />)
  await escribirContrasenas('vieja123', 'nueva123', 'nueva124')
  expect(await screen.findByText(/no son iguales/)).toBeTruthy()
  expect(remoto.auth.signInWithPassword).not.toHaveBeenCalled()

  cleanup()
  remoto.auth.signInWithPassword.mockResolvedValueOnce({
    error: Object.assign(new Error('Invalid login credentials'), {
      code: 'invalid_credentials',
    }),
  })
  montar(<MiCuentaPage />)
  await escribirContrasenas('equivocada', 'nueva123', 'nueva123')
  expect(await screen.findByText(/contraseña actual no es correcta/)).toBeTruthy()
  expect(remoto.auth.updateUser).not.toHaveBeenCalled()

  cleanup()
  montar(<MiCuentaPage />)
  await escribirContrasenas('vieja123', 'nueva123', 'nueva123')
  expect(await screen.findByText(/Tu contraseña se cambió/)).toBeTruthy()
  expect(remoto.auth.updateUser).toHaveBeenCalledWith({ password: 'nueva123' })
})

it('quien entra con el enlace del correo debe elegir contraseña antes de seguir', async () => {
  const rutas = (
    <Routes>
      <Route element={<RequireAuth />}>
        <Route index element={<p>Inicio</p>} />
        <Route path="mi-cuenta" element={<p>Mi cuenta</p>} />
      </Route>
      <Route path="nueva-contrasena" element={<NuevaContrasenaPage />} />
    </Routes>
  )
  const auth = montar(rutas, { recuperando: true })
  expect(screen.queryByText('Inicio')).toBeNull()
  await escribirContrasenas(null, 'nueva123', 'nueva123')
  await waitFor(() => expect(auth.terminarRecuperacion).toHaveBeenCalledOnce())
  expect(remoto.auth.signInWithPassword).not.toHaveBeenCalled()

  cleanup()
  montar(<NuevaContrasenaPage />, { session: null })
  expect(screen.getByText(/enlace ya se usó o venció/)).toBeTruthy()
})

it('renovar propone una fecha válida y la envía a la base', async () => {
  montar(<DevolverPage />)
  const usuario = userEvent.setup()
  await usuario.click(await screen.findByRole('button', { name: 'Renovar' }))
  await usuario.click(screen.getByRole('button', { name: 'Sí, renovar' }))
  expect(await screen.findByText(/Préstamo renovado/)).toBeTruthy()
  expect(remoto.rpc).toHaveBeenCalledWith('renovar_prestamo', {
    p_prestamo_id: 7,
    p_fecha_limite: sumarDias(hoy, 7),
  })
})

it('anular exige un motivo', async () => {
  montar(<HistorialPrestamosPage />)
  const usuario = userEvent.setup()
  await usuario.click(await screen.findByRole('button', { name: /^Anular el préstamo/ }))
  await usuario.click(screen.getByRole('button', { name: 'Sí, anular préstamo' }))
  expect(remoto.rpc).not.toHaveBeenCalled()
  await usuario.type(screen.getByLabelText('Motivo'), ' Persona equivocada ')
  await usuario.click(screen.getByRole('button', { name: 'Sí, anular préstamo' }))
  expect(await screen.findByText(/quedó anulado/)).toBeTruthy()
  expect(remoto.rpc).toHaveBeenCalledWith('anular_prestamo', {
    p_prestamo_id: 7,
    p_motivo: 'Persona equivocada',
  })
})

it('un préstamo anulado se ve en el historial, pero no suma ni cuenta como atraso', async () => {
  Object.assign(remoto.tablas.prestamos[0] as object, {
    fecha_devolucion: new Date().toISOString(),
    anulado_en: new Date().toISOString(),
    motivo_anulacion: 'Persona equivocada',
  })
  montar(<HistorialPrestamosPage />)
  expect(await screen.findByText('Motivo: Persona equivocada')).toBeTruthy()
  expect(within(screen.getByRole('table')).getByText('Anulado')).toBeTruthy()
  expect(screen.getByText('Total de préstamos').nextSibling?.textContent).toBe('0')
  expect(screen.queryByRole('button', { name: /^Anular el préstamo/ })).toBeNull()
})

const persona: Persona = {
  id: 1,
  codigo: 'PER-000001',
  tipoPersonaId: 1,
  tipoPersona: 'Alumno',
  nombres: 'Ana',
  apellidoPaterno: 'Pérez',
  apellidoMaterno: null,
  dni: '12345678',
  correo: null,
  grado: 9,
  seccion: 'B',
  celular: null,
  activo: true,
}
function montarEdicion() {
  const avisos = { onCerrar: vi.fn(), onGuardado: vi.fn(), onEliminada: vi.fn() }
  montar(
    <EditarPersonaDialog
      persona={persona}
      abierto
      tipos={[{ id: 1, nombre: 'Alumno' }]}
      {...avisos}
    />,
  )
  return avisos
}

it('el DNI se corrige con confirmación y avisa si pertenece a otra persona', async () => {
  remoto.errores['cambiar personas'] = { code: '23505', message: 'duplicate key' }
  const avisos = montarEdicion()
  const usuario = userEvent.setup()
  const dni = screen.getByLabelText('DNI')
  await usuario.clear(dni)
  await usuario.type(dni, '87654321')
  await usuario.click(screen.getByRole('button', { name: 'Revisar y guardar' }))
  expect(await screen.findByText(/El DNI cambiará a/)).toBeTruthy()
  await usuario.click(screen.getByRole('button', { name: 'Sí, guardar cambios' }))
  expect(await screen.findByText(/otra persona registrada con ese DNI/)).toBeTruthy()
  expect(avisos.onGuardado).not.toHaveBeenCalled()

  remoto.errores = {}
  await usuario.click(screen.getByRole('button', { name: 'Revisar y guardar' }))
  await usuario.click(await screen.findByRole('button', { name: 'Sí, guardar cambios' }))
  await waitFor(() => expect(avisos.onGuardado).toHaveBeenCalledOnce())
  expect(remoto.cambios.at(-1)?.datos).toMatchObject({ dni: '87654321', activo: true })
})

it('eliminar a una persona con historial explica qué hacer en su lugar', async () => {
  remoto.errores['borrar personas'] = { code: '23503', message: 'violates foreign key' }
  const avisos = montarEdicion()
  const usuario = userEvent.setup()
  await usuario.click(screen.getByRole('button', { name: 'Eliminar persona' }))
  expect(remoto.cambios).toEqual([])
  await usuario.click(screen.getByRole('button', { name: 'Sí, eliminar' }))
  expect(await screen.findByText(/cambia su estado a Inactivo/)).toBeTruthy()
  expect(avisos.onEliminada).not.toHaveBeenCalled()
})

it('si el préstamo incumple una regla muestra el motivo y conserva lo elegido', async () => {
  remoto.errores['crear prestamos'] = {
    code: 'BL001',
    message: 'Esta persona no puede tener más de 1 material en préstamo a la vez.',
  }
  montar(
    <PrestarPage
      personaInicial={{
        id: 1,
        nombreCompleto: 'Pérez, Ana',
        dni: '12345678',
        tipo: 'Alumno',
      }}
    />,
  )
  const usuario = userEvent.setup()
  await usuario.click(await screen.findByRole('button', { name: 'Elegir este material' }))
  await usuario.click(screen.getByRole('button', { name: /Elegir: BIB-000001/ }))
  await usuario.click(screen.getByRole('button', { name: 'Revisar préstamo' }))
  await usuario.click(
    await screen.findByRole('button', { name: 'Sí, registrar préstamo' }),
  )
  expect(await screen.findByText(/no puede tener más de 1 material/)).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Material elegido' })).toBeTruthy()
})

it('las reglas de préstamo validan la cantidad y se pueden quitar', async () => {
  montar(<ReglasPrestamoPage />)
  const usuario = userEvent.setup()
  const limitar = await screen.findByRole('checkbox', { name: /Limitar cuántos/ })
  await usuario.click(limitar)
  const cantidad = screen.getByLabelText('Cantidad máxima por persona')
  await usuario.clear(cantidad)
  await usuario.type(cantidad, '0')
  await usuario.click(screen.getByRole('button', { name: 'Guardar reglas' }))
  expect(await screen.findByText(/entre 1 y 100/)).toBeTruthy()
  expect(remoto.cambios).toEqual([])
  await usuario.click(limitar)
  await usuario.click(screen.getByRole('checkbox', { name: /atrasados/ }))
  await usuario.click(screen.getByRole('button', { name: 'Guardar reglas' }))
  expect(await screen.findByText(/reglas se guardaron/)).toBeTruthy()
  expect(remoto.cambios[0].datos).toEqual({
    maximo_por_persona: null,
    bloquear_atrasados: true,
  })
})

it('la lista de Excel omite a quien ya está registrado y pide confirmar', async () => {
  const { default: ExcelJS } = await import('exceljs')
  const libro = new ExcelJS.Workbook()
  libro.addWorksheet('Lista').addRows([
    ['DNI', 'Apellido paterno', 'Nombres'],
    ['12345678', 'Pérez', 'Ana'],
    ['11112222', 'Soto', 'Luis'],
  ])
  const buffer = await libro.xlsx.writeBuffer()
  const archivo = new File(['x'], 'lista.xlsx')
  archivo.arrayBuffer = async () => buffer as unknown as ArrayBuffer
  remoto.rpc.mockResolvedValue({ data: { creadas: 1, omitidas: 0 }, error: null })
  montar(<ImportarPersonas />)
  const usuario = userEvent.setup()
  const campo = screen.getByLabelText(/^Lista de personas/) as HTMLInputElement
  await waitFor(() => expect(campo.disabled).toBe(false))
  await usuario.upload(campo, archivo)
  await usuario.click(await screen.findByRole('button', { name: 'Registrar 1 persona' }))
  expect(remoto.rpc).not.toHaveBeenCalled()
  await usuario.click(screen.getByRole('button', { name: 'Sí, registrar' }))
  expect(await screen.findByText(/Se registró 1 persona/)).toBeTruthy()
  expect(remoto.rpc.mock.calls[0][1].p_filas).toEqual([
    {
      dni: '11112222',
      apellido_paterno: 'Soto',
      apellido_materno: '',
      nombres: 'Luis',
      tipo: 'Alumno',
      correo: '',
      grado: null,
      seccion: '',
      celular: '',
    },
  ])
})

it('morosos agrupa por persona solo lo que sigue sin devolver', () => {
  const atraso = { estaAtrasado: true, fechaLimite: '2026-01-01' }
  const lista = agruparMorosos([
    prestamo({ id: 1, ...atraso, diasAtraso: 2 }),
    prestamo({ id: 2, ...atraso, diasAtraso: 9 }),
    prestamo({ id: 3, ...atraso, diasAtraso: 5, fechaDevolucion: '2026-01-06' }),
    prestamo({ id: 4, personaId: 2, persona: 'Álvarez, Eva', ...atraso, diasAtraso: 1 }),
    prestamo({ id: 5, personaId: 3 }),
  ])
  expect(lista.map(({ persona }) => persona)).toEqual(['Álvarez, Eva', 'Pérez, Ana'])
  expect(lista[1].prestamos.map(({ id }) => id)).toEqual([2, 1])
})

it('los más prestados respetan las fechas y no cuentan lo anulado', () => {
  const lista = [
    prestamo({ id: 1, fechaPrestamo: '2026-03-01' }),
    prestamo({ id: 2, fechaPrestamo: '2026-03-31', personaId: 2, persona: 'Soto, Luis' }),
    prestamo({
      id: 3,
      fechaPrestamo: '2026-03-10',
      materialId: 2,
      titulo: 'Warma Kuyay',
    }),
    prestamo({ id: 4, fechaPrestamo: '2026-04-01' }),
    prestamo({ id: 5, fechaPrestamo: '2026-03-10', anulado: true }),
  ]
  const marzo = resumirPeriodo(lista, '2026-03-01', '2026-03-31')
  expect(marzo).toMatchObject({ prestamos: 3, personas: 2 })
  expect(marzo.materiales.map(({ nombre, prestamos }) => [nombre, prestamos])).toEqual([
    ['Paco Yunque', 2],
    ['Warma Kuyay', 1],
  ])
  expect(resumirPeriodo(lista, '', '').prestamos).toBe(4)
})
