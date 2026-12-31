import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { LectorProvider } from '@/features/lector'
import { PrestamosPage } from '@/features/prestamos/PrestamosPage'
import { DevolverPage } from '@/features/devoluciones/DevolverPage'
import { consultarCredencial } from '@/features/personas/api'
import { fechaBiblioteca, sumarDias } from '@/lib/fechas'
import {
  obtenerPrestamosPendientes,
  registrarDevolucion,
} from '@/features/devoluciones/api'

vi.mock('@/features/personas/api', () => ({ consultarCredencial: vi.fn() }))
vi.mock('@/features/devoluciones/api', () => ({
  obtenerPrestamosPendientes: vi.fn(),
  registrarDevolucion: vi.fn(),
}))
// Aislar el formulario de libros: esta prueba verifica la transferencia de la persona.
vi.mock('@/features/prestamos/PrestarPage', () => ({
  PrestarPage: ({ personaInicial }: { personaInicial?: { nombreCompleto: string } }) => (
    <p>Persona elegida: {personaInicial?.nombreCompleto}</p>
  ),
}))
vi.mock('@/features/prestamos/HistorialPrestamosPage', () => ({
  HistorialPrestamosPage: () => null,
}))

const pendiente = {
  id: 15,
  codigo: 'BIB-000001',
  titulo: 'Libro elegido',
  persona: 'Ana Pérez',
  dni: '12345678',
  tipoPersona: 'Estudiante',
  fechaPrestamo: '2020-01-01',
  fechaLimite: null,
}
function montar(elemento: React.ReactNode, ruta = '/prestamos') {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={cliente}>
      <MemoryRouter initialEntries={[ruta]}>
        <LectorProvider>{elemento}</LectorProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}
beforeEach(() => {
  vi.mocked(obtenerPrestamosPendientes).mockResolvedValue([
    pendiente,
    { ...pendiente, id: 16, codigo: 'BIB-000002', titulo: 'Otro libro' },
  ])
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

it('el mostrador transfiere la persona de la credencial al formulario de préstamo', async () => {
  vi.mocked(consultarCredencial).mockResolvedValue({
    persona: {
      id: 1,
      codigo: 'PER-000001',
      nombres: 'Ana',
      apellidoPaterno: 'Pérez',
      apellidoMaterno: 'López',
      dni: '12345678',
      tipoPersona: 'Estudiante',
      activo: true,
    },
    pendientes: 0,
    atrasados: 0,
    maxDiasAtraso: 0,
    prestamos: [],
  })
  montar(<PrestamosPage />)
  const usuario = userEvent.setup()
  await usuario.type(
    screen.getByLabelText('Código de libro, credencial o DNI'),
    'PER-000001{Enter}',
  )
  await usuario.click(
    await screen.findByRole('button', { name: 'Prestar a esta persona' }),
  )
  expect(await screen.findByText('Persona elegida: Pérez López, Ana')).toBeTruthy()
})

it('el enlace de credencial filtra el préstamo y exige confirmación antes de devolverlo', async () => {
  vi.mocked(registrarDevolucion).mockResolvedValue({
    codigo: pendiente.codigo,
    titulo: pendiente.titulo,
    persona: pendiente.persona,
    fechaDevolucion: '2026-10-31',
  })
  montar(<DevolverPage />, '/prestamos?tab=devolver&prestamoId=15')
  await screen.findByRole('button', { name: 'Sí, registrar devolución' })
  expect(screen.getAllByText('Libro elegido')).toHaveLength(2)
  expect(screen.queryByText('Otro libro')).toBeNull()
  expect(registrarDevolucion).not.toHaveBeenCalled()
  const usuario = userEvent.setup()
  await usuario.click(
    await screen.findByRole('button', { name: 'Sí, registrar devolución' }),
  )
  await waitFor(() => expect(registrarDevolucion).toHaveBeenCalledTimes(1))
  expect(vi.mocked(registrarDevolucion).mock.calls[0][0].id).toBe(15)
})

it('permite devolver un segundo libro desde la credencial sin quedarse en el primer resumen', async () => {
  vi.mocked(registrarDevolucion).mockResolvedValue({
    codigo: pendiente.codigo,
    titulo: pendiente.titulo,
    persona: pendiente.persona,
    fechaDevolucion: '2026-10-31',
  })
  const prestamo = {
    fechaPrestamo: '2020-01-01',
    fechaLimite: null,
    diasAtraso: 0,
  }
  vi.mocked(consultarCredencial).mockResolvedValue({
    persona: {
      id: 1,
      codigo: 'PER-000001',
      nombres: 'Ana',
      apellidoPaterno: 'Pérez',
      apellidoMaterno: null,
      dni: '12345678',
      tipoPersona: 'Estudiante',
      activo: true,
    },
    pendientes: 2,
    atrasados: 0,
    maxDiasAtraso: 0,
    prestamos: [
      { ...prestamo, id: 15, codigo: 'BIB-000001', titulo: 'Libro elegido' },
      { ...prestamo, id: 16, codigo: 'BIB-000002', titulo: 'Otro libro' },
    ],
  })
  montar(<PrestamosPage />)
  const usuario = userEvent.setup()
  await usuario.type(
    screen.getByLabelText('Código de libro, credencial o DNI'),
    "PER'000001{Enter}",
  )
  expect(vi.mocked(consultarCredencial).mock.calls[0][0]).toBe('PER-000001')
  await usuario.click(await screen.findByRole('link', { name: /Devolver BIB-000001/ }))
  await usuario.click(
    await screen.findByRole('button', { name: 'Sí, registrar devolución' }),
  )
  await screen.findByText(/Devolución registrada/)
  await usuario.click(screen.getByRole('link', { name: /Devolver BIB-000002/ }))
  expect(
    await screen.findByRole('button', { name: 'Sí, registrar devolución' }),
  ).toBeTruthy()
  expect(screen.queryByText(/Devolución registrada/)).toBeNull()
})

it('los accesos de Gráficos abren solo los préstamos que anuncian', async () => {
  const hoy = fechaBiblioteca()
  const con = (id: number, titulo: string, fechaLimite: string | null) => ({
    ...pendiente,
    id,
    titulo,
    fechaLimite,
  })
  vi.mocked(obtenerPrestamosPendientes).mockResolvedValue([
    con(1, 'Vence pronto', sumarDias(hoy, 7)),
    con(2, 'Vence después', sumarDias(hoy, 8)),
    con(3, 'Ya venció', sumarDias(hoy, -1)),
    con(4, 'Sin plazo', null),
  ])
  montar(<DevolverPage />, '/prestamos?tab=devolver&mostrar=por-vencer')
  expect(await screen.findByText('Vence pronto')).toBeTruthy()
  for (const titulo of ['Vence después', 'Ya venció', 'Sin plazo'])
    expect(screen.queryByText(titulo)).toBeNull()
  const usuario = userEvent.setup()
  await usuario.selectOptions(screen.getByLabelText('Mostrar'), 'Atrasados')
  expect(screen.getByText('Ya venció')).toBeTruthy()
  expect(screen.queryByText('Vence pronto')).toBeNull()
  await usuario.selectOptions(screen.getByLabelText('Mostrar'), 'Todos los pendientes')
  expect(screen.getByText('Sin plazo')).toBeTruthy()
})
