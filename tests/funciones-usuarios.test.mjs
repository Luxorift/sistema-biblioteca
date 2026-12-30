import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import vm from 'node:vm'
import ts from 'typescript'

// Ejecutar los handlers reales sin red ni claves de Supabase.
const leer = async (ruta) =>
  (await readFile(new URL(`../supabase/functions/${ruta}`, import.meta.url), 'utf8'))
    .replace(/^import [^;]*? from .*\r?\n/gm, '')
    .replace(/^export /gm, '')
const compartido = await leer('_shared/administrador.ts')
const compilar = async (nombre) =>
  ts.transpileModule(`${compartido}\n${await leer(`${nombre}/index.ts`)}`, {
    compilerOptions: { target: ts.ScriptTarget.ES2022 },
  }).outputText
const funciones = {
  'crear-usuario': await compilar('crear-usuario'),
  'cambiar-contrasena': await compilar('cambiar-contrasena'),
}

function handler({
  funcion = 'crear-usuario',
  activo = true,
  cambiarError = null,
  perfilError = false,
  limpiezaError = false,
  crearError = null,
  rol = 'admin',
} = {}) {
  let callback
  const llamadas = []
  const perfil = {
    select: () => perfil,
    eq: () => perfil,
    single: async () => ({ data: { rol, activo }, error: null }),
  }
  const escritura = {
    upsert: () => escritura,
    select: () => escritura,
    single: async () => ({
      data: perfilError ? null : { id: 'nuevo', nombre: 'Ana', rol: 'bibliotecario' },
      error: perfilError ? { message: 'Error simulado' } : null,
    }),
  }
  const llamador = {
    auth: { getUser: async () => ({ data: { user: { id: 'admin' } }, error: null }) },
    from: () => perfil,
  }
  const admin = {
    auth: {
      admin: {
        createUser: async (input) => {
          llamadas.push(['crear', input])
          if (crearError) return { data: { user: null }, error: crearError }
          return { data: { user: { id: 'nuevo' } }, error: null }
        },
        updateUserById: async (id, cambios) => {
          llamadas.push(['cambiar', id, cambios])
          return { error: cambiarError }
        },
        deleteUser: async (id) => {
          llamadas.push(['eliminar', id])
          return { error: limpiezaError ? { message: 'Error simulado' } : null }
        },
      },
    },
    from: () => escritura,
  }
  vm.runInNewContext(funciones[funcion], {
    serve: (fn) => {
      callback = fn
    },
    createClient: (_url, key) => (key === 'SUPABASE_SERVICE_ROLE_KEY' ? admin : llamador),
    Deno: { env: { get: (name) => name } },
    Request,
    Response,
    console: { error: () => {} },
  })
  return {
    llamadas,
    enviar: (body) =>
      callback(
        new Request('https://example.test', {
          method: 'POST',
          headers: { Authorization: 'Bearer prueba', 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }),
      ),
  }
}
const input = {
  email: 'ana@example.test',
  password: ' clave con espacios ',
  nombre: 'Ana',
  rol: 'bibliotecario',
}

test('crear usuario conserva exactamente la contraseña', async () => {
  const mock = handler()
  assert.equal((await mock.enviar(input)).status, 200)
  assert.equal(mock.llamadas[0][1].password, input.password)
})
test('si falla el perfil, elimina la cuenta creada en Auth', async () => {
  const mock = handler({ perfilError: true })
  const respuesta = await mock.enviar(input)
  assert.equal(respuesta.status, 500)
  assert.deepEqual(mock.llamadas[1], ['eliminar', 'nuevo'])
  assert.match((await respuesta.json()).error, /cuenta se revirtió/)
})
test('si también falla la compensación, informa que la cuenta requiere revisión', async () => {
  const mock = handler({ perfilError: true, limpiezaError: true })
  assert.match((await (await mock.enviar(input)).json()).error, /revisar la cuenta/)
})
test('un bibliotecario no puede crear cuentas', async () => {
  const mock = handler({ rol: 'bibliotecario' })
  assert.equal((await mock.enviar(input)).status, 403)
  assert.equal(mock.llamadas.length, 0)
})
test('JSON con tipos incorrectos devuelve 400 sin crear cuentas', async () => {
  const mock = handler()
  for (const body of [null, [], { ...input, nombre: 123 }, { ...input, password: {} }]) {
    assert.equal((await mock.enviar(body)).status, 400)
  }
  assert.equal(mock.llamadas.length, 0)
})
test('un correo repetido se explica en español', async () => {
  for (const crearError of [
    { code: 'email_exists', message: 'otro texto' },
    { message: 'A user with this email address has already been registered' },
  ]) {
    const respuesta = await handler({ crearError }).enviar(input)
    assert.equal(respuesta.ok, false)
    const { error } = await respuesta.json()
    assert.match(error, /correo/i)
    assert.doesNotMatch(error, /registered|otro texto/)
  }
})

test('un administrador asigna una contraseña nueva sin alterarla', async () => {
  const mock = handler({ funcion: 'cambiar-contrasena' })
  const respuesta = await mock.enviar({ usuarioId: 'ana', password: ' clave nueva ' })
  assert.equal(respuesta.status, 200)
  assert.equal(mock.llamadas.length, 1)
  assert.equal(mock.llamadas[0][1], 'ana')
  assert.equal(mock.llamadas[0][2].password, ' clave nueva ')
})
test('solo un administrador activo cambia contraseñas, y con datos válidos', async () => {
  const datos = { usuarioId: 'ana', password: 'clave nueva' }
  for (const opciones of [{ rol: 'bibliotecario' }, { activo: false }]) {
    const mock = handler({ funcion: 'cambiar-contrasena', ...opciones })
    assert.equal((await mock.enviar(datos)).status, 403)
    assert.equal(mock.llamadas.length, 0)
  }
  const mock = handler({ funcion: 'cambiar-contrasena' })
  for (const cuerpo of [
    null,
    { ...datos, password: '123' },
    { password: datos.password },
  ])
    assert.equal((await mock.enviar(cuerpo)).status, 400)
  assert.equal(mock.llamadas.length, 0)
})
test('si Supabase rechaza la contraseña, no se muestra su texto técnico', async () => {
  const cambiarError = { code: 'otro', message: 'Database error' }
  const mock = handler({ funcion: 'cambiar-contrasena', cambiarError })
  const respuesta = await mock.enviar({ usuarioId: 'ana', password: 'clave nueva' })
  assert.equal(respuesta.status, 400)
  assert.doesNotMatch((await respuesta.json()).error, /Database/)
})
