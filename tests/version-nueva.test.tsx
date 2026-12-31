// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const pagina = (archivo: string) =>
  `<html><head><script type="module" src="/assets/${archivo}"></script></head></html>`

beforeEach(() => {
  vi.resetModules()
  document.head.innerHTML = '<script type="module" src="/assets/index-vieja.js"></script>'
})
afterEach(() => {
  cleanup()
  document.head.innerHTML = ''
  vi.unstubAllGlobals()
  vi.doUnmock('exceljs')
})

async function abrirYFallar(respuesta: () => Promise<Response>) {
  const pedir = vi.fn(respuesta)
  vi.stubGlobal('fetch', pedir)
  const { vigilarVersion } = await import('@/lib/versionNueva')
  const { AvisoVersionNueva } = await import('@/components/layout/AvisoVersionNueva')
  render(<AvisoVersionNueva />)
  vigilarVersion()
  window.dispatchEvent(new Event('vite:preloadError'))
  await vi.waitFor(() => expect(pedir).toHaveBeenCalled())
}

it('ofrece volver a cargar si se publicó otra versión con la pestaña abierta', async () => {
  await abrirYFallar(async () => new Response(pagina('index-nueva.js')))
  await screen.findByRole('button', { name: 'Volver a cargar' })
  expect(screen.getByRole('status').textContent).toContain('El sistema se actualizó')
})

it.each([
  ['la versión es la misma', async () => new Response(pagina('index-vieja.js'))],
  ['no hay internet', () => Promise.reject(new TypeError('Failed to fetch'))],
])('no anuncia una versión nueva cuando %s', async (_, respuesta) => {
  await abrirYFallar(respuesta)
  await new Promise((listo) => setTimeout(listo, 50))
  expect(screen.queryByRole('status')).toBeNull()
})

it('explica qué hacer si la herramienta de Excel no se puede descargar', async () => {
  vi.doMock('exceljs', () => {
    throw new TypeError('Failed to fetch dynamically imported module')
  })
  const { crearPlantillaPersonas } =
    await import('@/features/intercambio-datos/leerPersonas')
  await expect(crearPlantillaPersonas()).rejects.toThrow('Vuelve a cargar la página')
})
