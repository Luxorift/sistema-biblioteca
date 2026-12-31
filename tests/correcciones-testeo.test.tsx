import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { act, cleanup, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { dehydrate, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import { obtenerCopiasParaEtiquetas } from '@/features/etiquetas/api'
import { EtiquetasPage } from '@/features/etiquetas/EtiquetasPage'
import { EntradaCodigo, LectorProvider } from '@/features/lector'
import { completarCodigo } from '@/features/lector/identificarCodigo'
import { consultarCredencial, obtenerPersonas } from '@/features/personas/api'
import { usarCopiaLocal } from '@/lib/sinConexion/copiaLocal'

vi.mock('@/features/ejemplares/api', () => ({ consultarCopia: vi.fn() }))
vi.mock('@/features/etiquetas/api', () => ({ obtenerCopiasParaEtiquetas: vi.fn() }))
vi.mock('@/features/personas/api', () => ({
  consultarCredencial: vi.fn(),
  obtenerPersonas: vi.fn(),
}))

const montar = (pantalla: React.ReactNode) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter>
        <LectorProvider>{pantalla}</LectorProvider>
      </MemoryRouter>
    </QueryClientProvider>,
  )

beforeEach(() => {
  vi.clearAllMocks()
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true
  }
  HTMLDialogElement.prototype.close = function () {
    this.open = false
  }
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

it('lo recuperado de la copia sin conexión se muestra, pero se vuelve a consultar', async () => {
  const antes = new QueryClient()
  antes.setQueryData(['prestamos', 'pendientes'], ['libro ya devuelto'])
  const copia = { guardadaEn: Date.now(), consultas: dehydrate(antes) }
  // jsdom no trae IndexedDB: se imita solo la lectura de la copia.
  const pedido = { result: copia, onsuccess: () => {}, transaction: {} }
  const tabla = {
    get: () => {
      queueMicrotask(() => pedido.onsuccess())
      return pedido
    },
  }
  const apertura = {
    onsuccess: () => {},
    result: { transaction: () => ({ objectStore: () => tabla }), close: () => {} },
  }
  vi.stubGlobal('indexedDB', {
    open: () => {
      queueMicrotask(() => apertura.onsuccess())
      return apertura
    },
  })

  const cliente = new QueryClient()
  await usarCopiaLocal(cliente)
  const consulta = cliente.getQueryState(['prestamos', 'pendientes'])
  expect(consulta?.data).toEqual(['libro ya devuelto'])
  expect(consulta?.isInvalidated).toBe(true)
})

it('dibuja las etiquetas por páginas y todas solo al imprimir', async () => {
  vi.mocked(obtenerCopiasParaEtiquetas).mockResolvedValue(
    Array.from({ length: 120 }, (_, indice) => ({
      id: indice + 1,
      materialId: 1,
      codigo: `BIB-${String(indice + 1).padStart(6, '0')}`,
      titulo: 'Paco Yunque',
      autores: [],
      ubicacion: null,
      tipo: 'Libro',
      estado: 'disponible',
    })),
  )
  montar(<EtiquetasPage />)
  const usuario = userEvent.setup()
  const dibujadas = () => document.querySelectorAll('article').length
  await usuario.click(await screen.findByRole('button', { name: /Seleccionar todas/ }))
  expect(dibujadas()).toBe(0)
  await usuario.click(screen.getByRole('button', { name: /Vista previa/ }))
  expect(dibujadas()).toBe(50)
  act(() => void window.dispatchEvent(new Event('beforeprint')))
  expect(dibujadas()).toBe(120)
  act(() => void window.dispatchEvent(new Event('afterprint')))
  expect(dibujadas()).toBe(50)
  // Las reglas de impresión ocultan <header> y <footer>.
  expect(document.querySelector('article header, article footer')).toBeNull()
})

it('completa los ceros de un código escrito a mano', () => {
  expect(completarCodigo('bib-2')).toBe('bib-000002')
  expect(completarCodigo('PER 15')).toBe('PER-000015')
  expect(completarCodigo('BIB-000001')).toBe('BIB-000001')
  expect(completarCodigo('9786123171234')).toBe('9786123171234')
})

it('atiende a una persona escribiendo su DNI', async () => {
  const persona = { codigo: 'PER-000007', dni: '71234567' }
  vi.mocked(obtenerPersonas).mockImplementation(
    async ({ buscar }) =>
      ({
        total: 1,
        personas: buscar === persona.dni ? [persona] : [],
      }) as unknown as Awaited<ReturnType<typeof obtenerPersonas>>,
  )
  montar(<EntradaCodigo />)
  const usuario = userEvent.setup()
  const campo = screen.getByLabelText(/DNI/)
  await usuario.type(campo, '99999999{Enter}')
  await screen.findByText('No hay ninguna persona registrada con ese DNI.')
  await usuario.clear(campo)
  await usuario.type(campo, '71234567{Enter}')
  await waitFor(() =>
    expect(vi.mocked(consultarCredencial).mock.calls[0]?.[0]).toBe('PER-000007'),
  )
})
