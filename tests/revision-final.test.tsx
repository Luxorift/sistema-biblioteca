import { useState } from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { RequireAuth } from '@/features/auth/RequireAuth'
import { AuthContext, type AuthContextValue } from '@/features/auth/AuthContext'
import { RevisionFilas } from '@/features/intercambio-datos/components/RevisionFilas'
import type { FilaInventario } from '@/features/intercambio-datos/types'
import { EstadoPrestamoBadge } from '@/features/prestamos/components/EstadoPrestamoBadge'
import type { PrestamoHistorico } from '@/features/prestamos/types'
import { MemoryRouter } from 'react-router-dom'

afterEach(cleanup)

const prestamo = {
  fechaPrestamo: '2026-12-01',
  fechaLimite: '2026-12-10',
  fechaDevolucion: null,
  estaAtrasado: false,
} as PrestamoHistorico

it.each([
  [{ estaAtrasado: false, fechaDevolucion: null }, 'Pendiente'],
  [{ estaAtrasado: true, fechaDevolucion: null }, 'Atrasado'],
  [{ estaAtrasado: false, fechaDevolucion: '2026-12-09' }, 'Devuelto'],
  [{ estaAtrasado: true, fechaDevolucion: '2026-12-20' }, 'Devuelto con atraso'],
])('distingue lo que sigue atrasado de lo que ya se devolvió: %o', (cambios, texto) => {
  render(<EstadoPrestamoBadge prestamo={{ ...prestamo, ...cambios }} />)
  expect(screen.getByText(texto)).toBeTruthy()
})

it('sin conexión ofrece reintentar en vez de decir que la cuenta no tiene acceso', async () => {
  const reintentar = vi.fn()
  const auth = {
    session: { user: { id: 'u' } },
    perfil: null,
    cargando: false,
    errorConexion: true,
    reintentar,
    salir: vi.fn(),
  } as unknown as AuthContextValue
  render(
    <AuthContext.Provider value={auth}>
      <MemoryRouter>
        <RequireAuth />
      </MemoryRouter>
    </AuthContext.Provider>,
  )
  await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }))
  expect(reintentar).toHaveBeenCalledOnce()
  expect(screen.queryByText(/no tiene acceso/i)).toBeNull()
})

it('al corregir una fila del Excel conserva los espacios y no la oculta a medio escribir', async () => {
  const inicial: FilaInventario = {
    id: 'a',
    hoja: 'Comunicación',
    fila: 36,
    titulo: 'Libro',
    autores: [],
    editorial: '',
    cantidad: '1',
    anio: 's/f',
    ubicacion: 'Estante A-Nivel 1',
    tipo: 'Libro',
    categoria: '',
    originales: {} as FilaInventario['originales'],
    omitir: false,
  }
  let actual = inicial
  function Prueba() {
    const [fila, setFila] = useState(inicial)
    actual = fila
    return (
      <RevisionFilas
        filas={[fila]}
        onCorregir={(_id, cambios) => setFila((previa) => ({ ...previa, ...cambios }))}
      />
    )
  }
  render(<Prueba />)
  const usuario = userEvent.setup()
  const anio = screen.getByLabelText(/^Año \(/)
  await usuario.clear(anio)
  await usuario.type(anio, '2015')
  await usuario.type(screen.getByLabelText(/^Autores/), 'Juan Pérez / Ana Ruiz')
  expect(actual.anio).toBe('2015')
  expect(actual.autores).toEqual(['Juan Pérez', 'Ana Ruiz'])
})
