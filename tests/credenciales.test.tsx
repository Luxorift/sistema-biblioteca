import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { CredencialesPage } from '@/features/personas/CredencialesPage'
import { obtenerPersonas } from '@/features/personas/api'
import type { Persona } from '@/features/personas/types'

vi.mock('@/features/personas/api', () => ({
  obtenerPersonas: vi.fn(),
}))

const persona: Persona = {
  id: 1,
  codigo: 'PER-000001',
  nombres: 'Ana',
  apellidoPaterno: 'Pérez',
  apellidoMaterno: null,
  dni: '12345678',
  correo: null,
  tipoPersonaId: 1,
  tipoPersona: 'Estudiante',
  activo: true,
}

function montar(elemento: React.ReactNode, ruta = '/prestamos') {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  render(
    <QueryClientProvider client={cliente}>
      <MemoryRouter initialEntries={[ruta]}>{elemento}</MemoryRouter>
    </QueryClientProvider>,
  )
}
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})
beforeEach(() => {
  vi.mocked(obtenerPersonas).mockReset()
})

describe('impresión de credenciales', () => {
  it('preselecciona una credencial desde personas y genera su código de barras', async () => {
    vi.mocked(obtenerPersonas).mockResolvedValue({ personas: [persona], total: 1 })
    const imprimir = vi.spyOn(window, 'print').mockImplementation(() => {})
    montar(<CredencialesPage />, '/credenciales?codigo=PER-000001')
    const boton = await screen.findByRole('button', { name: 'Imprimir credenciales (1)' })
    const codigo = screen.getByLabelText('Código de barras Code 128 para PER-000001')
    await waitFor(() => expect(codigo.querySelectorAll('rect').length).toBeGreaterThan(0))
    await userEvent.click(boton)
    expect(imprimir).toHaveBeenCalledTimes(1)
  })

  it('conserva la selección al cambiar de página e impide imprimir una selección vacía', async () => {
    const segunda = { ...persona, id: 26, codigo: 'PER-000026', nombres: 'Luis' }
    vi.mocked(obtenerPersonas).mockImplementation(async (filtros) => ({
      personas: [filtros.pagina === 0 ? persona : segunda],
      total: 26,
    }))
    montar(<CredencialesPage />)
    expect(
      (
        screen.getByRole('button', {
          name: 'Imprimir credenciales (0)',
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true)
    const usuario = userEvent.setup()
    await usuario.click(await screen.findByLabelText('Seleccionar PER-000001'))
    await usuario.click(screen.getByRole('button', { name: 'Siguiente' }))
    await usuario.click(await screen.findByLabelText('Seleccionar PER-000026'))
    expect(screen.getByRole('button', { name: 'Imprimir credenciales (2)' })).toBeTruthy()
    await usuario.click(screen.getByRole('button', { name: 'Limpiar selección' }))
    expect(
      (
        screen.getByRole('button', {
          name: 'Imprimir credenciales (0)',
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true)
  })
})
