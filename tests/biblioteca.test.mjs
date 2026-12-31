import { after, before, beforeEach, test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'
import { pg_trgm } from '@electric-sql/pglite/contrib/pg_trgm'
import { unaccent } from '@electric-sql/pglite/contrib/unaccent'
import { fechaBiblioteca, diasEntreFechas, instantePrestamo } from '../src/lib/fechas.ts'

const db = new PGlite({ extensions: { pg_trgm, unaccent } })
const admin = '00000000-0000-0000-0000-000000000001'
const migration = await readFile(
  new URL(
    '../supabase/migrations/20261031000000_consistencia_biblioteca.sql',
    import.meta.url,
  ),
  'utf8',
)
const migracionUbicaciones = await readFile(
  new URL(
    '../supabase/migrations/20261031010000_ubicaciones_copias.sql',
    import.meta.url,
  ),
  'utf8',
)
const migracionExcel = await readFile(
  new URL(
    '../supabase/migrations/20261031020000_importacion_exportacion_excel.sql',
    import.meta.url,
  ),
  'utf8',
)
const migracionMejoras = await readFile(
  new URL(
    '../supabase/migrations/20261230000000_mejoras_bibliotecario.sql',
    import.meta.url,
  ),
  'utf8',
)
const migracionAmpliaciones = await readFile(
  new URL('../supabase/migrations/20261231000000_ampliaciones.sql', import.meta.url),
  'utf8',
)
const migracionArreglos = await readFile(
  new URL('../supabase/migrations/20261231010000_arreglos_testeo.sql', import.meta.url),
  'utf8',
)
const migracionUsuarios = await readFile(
  new URL(
    '../supabase/migrations/20261231020000_permiso_registrar_usuarios.sql',
    import.meta.url,
  ),
  'utf8',
)
before(async () => {
  await db.exec(`
    create schema auth; create schema extensions;
    create role authenticated; create role anon; create role service_role bypassrls;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid$$;
    grant usage on schema auth to authenticated, anon;
    grant execute on function auth.uid() to authenticated, anon;
  `)
  await db.exec(
    await readFile(
      new URL(
        '../supabase/migrations/20261007000000_esquema_inicial.sql',
        import.meta.url,
      ),
      'utf8',
    ),
  )
  // Comprobar también la asignación de credenciales a datos anteriores a la migración.
  await db.exec(`insert into tipos_persona(nombre) values('Anterior');
    insert into personas(tipo_persona_id,nombres,apellido_paterno,dni)
    values(1,'Persona','Existente','87654321');`)
  await db.exec(migration)
  assert.equal(
    (await db.query('select codigo from personas')).rows[0].codigo,
    'PER-000001',
  )
  await db.exec(
    `insert into tipos_material(nombre) values('Anterior'); insert into materiales(titulo,tipo_material_id) values('Copia anterior',1); insert into ejemplares(material_id) values(1);`,
  )
  await db.exec(migracionUbicaciones)
  await db.exec(migracionExcel)
  await db.exec(migracionMejoras)
  await db.exec(migracionAmpliaciones)
  await db.exec(migracionArreglos)
  await db.exec(migracionUsuarios)
  assert.equal(
    (await db.query('select ubicacion_id from ejemplares')).rows[0].ubicacion_id,
    null,
  )
  await db.exec(`insert into auth.users values ('${admin}');
    insert into public.perfiles(id,nombre,rol) values ('${admin}','Admin','admin');
    select set_config('request.jwt.claim.sub','${admin}',false);`)
})
beforeEach(async () => {
  await db.exec(`reset role;
    truncate public.importaciones_excel cascade;
    update public.ajustes_prestamo set maximo_por_persona=null, bloquear_atrasados=false, catalogo_publico=true;
    truncate public.pases_grado, public.inventarios restart identity cascade;
    truncate public.prestamos, public.ejemplares, public.material_autores, public.materiales,
      public.autores, public.editoriales, public.personas, public.tipos_persona,
      public.tipos_material, public.ubicaciones restart identity cascade;
    insert into public.ubicaciones(estante,nivel) values('A',1),('B',2);
    insert into public.tipos_material(nombre) values ('Libro');
    insert into public.tipos_persona(nombre) values ('Estudiante');
    insert into public.materiales(titulo,tipo_material_id) values ('Original',1);
    insert into public.ejemplares(material_id,ubicacion_id) values (1,1),(1,1);
    insert into public.autores(nombre) values ('García');
    insert into public.material_autores(material_id,autor_id) values(1,1);
    insert into public.personas(tipo_persona_id,nombres,apellido_paterno,dni)
      values(1,'Ana','Pérez','12345678');
    set role authenticated;`)
})
after(async () => {
  await db.close()
})

const prestar = (copia = 1) =>
  db.query(
    `insert into public.prestamos(ejemplar_id,persona_id,fecha_prestamo)
  values ($1,1,((now() at time zone 'America/Lima')::date + time '12:00') at time zone 'America/Lima') returning id`,
    [copia],
  )
const editar = async (total, disponibles, autores = ['Garcia'], ubicaciones) => {
  const actual = (
    await db.query(
      "select count(*)::int as n from ejemplares where material_id=1 and estado <> 'baja'",
    )
  ).rows[0].n
  const nuevas =
    ubicaciones ?? Array.from({ length: Math.max(0, total - actual) }, () => 1)
  return db.query(
    `select public.actualizar_material_con_ubicaciones(1,'Modificado',1,null,'Editorial Águila',2020::smallint,$1::text[],$2,$3,$4::bigint[])`,
    [autores, total, disponibles, nuevas],
  )
}

test('préstamo y devolución sincronizan el ejemplar; una segunda devolución falla', async () => {
  await prestar()
  assert.equal(
    (await db.query('select estado from ejemplares where id=1')).rows[0].estado,
    'prestado',
  )
  await assert.rejects(prestar(), /no está disponible/)
  await db.query(
    `select public.devolver_prestamo(1,(now() at time zone 'America/Lima')::date)`,
  )
  assert.equal(
    (await db.query('select estado from ejemplares where id=1')).rows[0].estado,
    'disponible',
  )
  await assert.rejects(
    db.query(
      `select public.devolver_prestamo(1,(now() at time zone 'America/Lima')::date)`,
    ),
    /ya fue devuelto/,
  )
  await prestar()
})

test('la base impide alterar el estado, borrar o reasignar un préstamo abierto', async () => {
  await prestar()
  for (const estado of ['disponible', 'perdido', 'en_reparacion', 'baja']) {
    await assert.rejects(
      db.query('update ejemplares set estado=$1 where id=1', [estado]),
      /debe coincidir/,
    )
  }
  await assert.rejects(
    db.query('delete from prestamos where id=1'),
    /no se pueden eliminar/,
  )
  await assert.rejects(
    db.query('update prestamos set ejemplar_id=2 where id=1'),
    /identidad/,
  )
  await assert.rejects(
    db.query("update ejemplares set estado='prestado' where id=2"),
    /debe coincidir/,
  )
  assert.equal(
    (await db.query('select estado from ejemplares where id=1')).rows[0].estado,
    'prestado',
  )
})

test('no se presta a una persona inactiva ni se desactiva con préstamos abiertos', async () => {
  await db.query('update personas set activo=false where id=1')
  await assert.rejects(prestar(), /no está activa/)
  await db.query('update personas set activo=true where id=1')
  await prestar()
  await assert.rejects(
    db.query('update personas set activo=false where id=1'),
    /préstamos pendientes/,
  )
})

test('el lote de préstamos revierte completo si una copia no está disponible', async () => {
  await db.query("update ejemplares set estado='en_reparacion' where id=2")
  await assert.rejects(
    db.query(`insert into prestamos(ejemplar_id,persona_id) values(1,1),(2,1)`),
    /no está disponible/,
  )
  assert.equal((await db.query('select count(*)::int as n from prestamos')).rows[0].n, 0)
  assert.equal(
    (await db.query('select estado from ejemplares where id=1')).rows[0].estado,
    'disponible',
  )
})

test('la base valida fechas futuras, vencimiento y devoluciones anteriores', async () => {
  await assert.rejects(
    db.query(`insert into prestamos(ejemplar_id,persona_id,fecha_prestamo)
    values(1,1,now()+interval '2 days')`),
    /no puede ser futura/,
  )
  await assert.rejects(
    db.query(`insert into prestamos(ejemplar_id,persona_id,fecha_limite)
    values(1,1,current_date-10)`),
    /anterior al préstamo/,
  )
  const prestamoId = (await prestar()).rows[0].id
  await assert.rejects(
    db.query(`select devolver_prestamo($1,current_date-10)`, [prestamoId]),
    /entre el préstamo y hoy/,
  )
  await assert.rejects(
    db.query(`select devolver_prestamo($1,current_date+10)`, [prestamoId]),
    /entre el préstamo y hoy/,
  )
  await db.query(
    `select devolver_prestamo($1,(now() at time zone 'America/Lima')::date)`,
    [prestamoId],
  )
  await assert.rejects(
    db.query('update prestamos set fecha_devolucion=null where id=$1', [prestamoId]),
    /no se puede modificar/,
  )
})

test('el rol bibliotecario puede operar pero no administrar perfiles', async () => {
  await db.exec(
    `reset role; update perfiles set rol='bibliotecario' where id='${admin}'; set role authenticated;`,
  )
  try {
    await editar(2, 2)
    await prestar()
    await db.query(
      `select devolver_prestamo(1,(now() at time zone 'America/Lima')::date)`,
    )
    const { rows } = await db.query(
      `update perfiles set rol='admin' where id=$1 returning id`,
      [admin],
    )
    assert.equal(rows.length, 0)
  } finally {
    await db.exec(
      `reset role; update perfiles set rol='admin' where id='${admin}'; set role authenticated;`,
    )
  }
})

test('editar reutiliza autores/editoriales normalizados y ajusta cantidades', async () => {
  await editar(3, 2, ['Garcia', 'GARCÍA'])
  assert.equal((await db.query('select count(*)::int as n from autores')).rows[0].n, 1)
  assert.equal(
    (await db.query('select count(*)::int as n from material_autores')).rows[0].n,
    1,
  )
  await editar(2, 1)
  const { rows } = await db.query(
    `select estado,count(*)::int as n from ejemplares group by estado`,
  )
  assert.deepEqual(Object.fromEntries(rows.map((r) => [r.estado, r.n])), {
    baja: 1,
    disponible: 1,
    en_reparacion: 1,
  })
})

test('un fallo al ajustar copias revierte título, editorial y autores', async () => {
  await db.query("update ejemplares set estado='perdido' where id=2")
  await assert.rejects(editar(2, 2, ['Otro autor']), /disponibles_invalidos/)
  assert.equal(
    (await db.query('select titulo from materiales where id=1')).rows[0].titulo,
    'Original',
  )
  assert.equal(
    (await db.query('select count(*)::int as n from editoriales')).rows[0].n,
    0,
  )
  assert.equal((await db.query('select nombre from autores')).rows[0].nombre, 'García')
  assert.equal(
    (await db.query('select autor_id from material_autores')).rows[0].autor_id,
    1,
  )
  await prestar()
  await assert.rejects(editar(0, 0), /prestados_bloquean/)
})

test('busca personas fuera de las primeras 100 y pagina con filtros y conteos', async () => {
  await db.query(`insert into personas(tipo_persona_id,nombres,apellido_paterno,dni)
    select 1,'Persona '||n,'Apellido',lpad((20000000+n)::text,8,'0') from generate_series(1,130) n`)
  const buscar = async (texto = '', pagina = 0) =>
    (
      await db.query(`select buscar_personas($1,null,null,null,$2,25) as resultado`, [
        texto,
        pagina,
      ])
    ).rows[0].resultado
  assert.equal((await buscar()).total, 131)
  assert.equal((await buscar('', 5)).personas.length, 6)
  assert.equal((await buscar('20000130')).personas[0].nombres, 'Persona 130')
  await prestar()
  assert.equal((await buscar('Perez')).personas[0].prestamos_activos, 1)
  assert.equal((await buscar('', 99)).total, 131)
  assert.equal((await buscar('apellido 20000130')).total, 1)
  assert.equal((await buscar('  APELLIDO   20000130 persona ')).total, 1)
  assert.equal((await buscar('apellido nadie')).total, 0)
})

test('RLS y funciones bloquean a un usuario sin perfil y al rol anónimo', async () => {
  await db.query(
    "select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000002',false)",
  )
  assert.equal((await db.query('select * from materiales')).rows.length, 0)
  await assert.rejects(editar(2, 2), /Sin permiso/)
  await assert.rejects(db.query('select buscar_personas()'), /Sin permiso/)
  await assert.rejects(db.query('select contexto_importacion_excel()'), /Sin permiso/)
  await assert.rejects(db.query('select exportar_biblioteca_excel(false)'), /Sin permiso/)
  await assert.rejects(
    db.query("select consultar_credencial('PER-000001')"),
    /Sin permiso/,
  )
  await db.exec('reset role; set role anon;')
  await assert.rejects(db.query('select buscar_personas()'), /permission denied/)
  await assert.rejects(
    db.query("select consultar_credencial('PER-000001')"),
    /permission denied/,
  )
  await db.exec('reset role;')
  await db.query("select set_config('request.jwt.claim.sub',$1,false)", [admin])
})

const consultar = async (codigo) =>
  (await db.query('select consultar_credencial($1) as resultado', [codigo])).rows[0]
    .resultado

test('las credenciales se generan, son únicas y permanecen estables al editar la persona', async () => {
  await db.query(`insert into personas(tipo_persona_id,nombres,apellido_paterno,dni)
    values(1,'Luis','Díaz','23456789')`)
  const codigos = (await db.query('select codigo from personas order by id')).rows.map(
    (p) => p.codigo,
  )
  assert.deepEqual(codigos, ['PER-000001', 'PER-000002'])
  await db.query("update personas set nombres='Ana María' where id=1")
  assert.equal((await consultar('PER-000001')).persona.nombres, 'Ana María')
  await assert.rejects(
    db.query("update personas set codigo='PER-999999' where id=1"),
    /DEFAULT/,
  )
  await assert.rejects(db.query('update personas set id=999 where id=1'), /DEFAULT/)
  await assert.rejects(
    db.query('update personas set id=DEFAULT where id=1'),
    /identificador/,
  )
  await db.query(`insert into personas(id,tipo_persona_id,nombres,apellido_paterno,dni)
    overriding system value values(1000000,1,'Millón','Prueba','34567890')`)
  assert.equal((await consultar('PER-1000000')).persona.id, 1000000)
})

test('el código se puede escanear o digitar y no se confunde con un libro o DNI', async () => {
  const resultado = await consultar('  per-000001\r\n')
  assert.equal(resultado.persona.id, 1)
  assert.deepEqual(resultado.resumen, {
    prestamos_pendientes: 0,
    prestamos_atrasados: 0,
    max_dias_atraso: 0,
  })
  assert.deepEqual(resultado.prestamos_pendientes, [])
  for (const codigo of ['BIB-000001', '12345678', 'PER-999999', '', null]) {
    assert.equal(await consultar(codigo), null)
  }
  const buscada = (await db.query("select buscar_personas('PER-000001') as resultado"))
    .rows[0].resultado
  assert.equal(buscada.personas[0].codigo, 'PER-000001')
})

test('la credencial muestra préstamos pendientes, atrasos por día y excluye los devueltos', async () => {
  await db.query('insert into ejemplares(material_id,ubicacion_id) values(1,1),(1,1)')
  await db.query(`insert into prestamos(ejemplar_id,persona_id,fecha_prestamo,fecha_limite) values
    (1,1,now()-interval '3 days',(now() at time zone 'America/Lima')::date-2),
    (2,1,now()-interval '3 days',(now() at time zone 'America/Lima')::date),
    (3,1,now()-interval '3 days',null),
    (4,1,now()-interval '3 days',(now() at time zone 'America/Lima')::date-1)`)
  await db.query("select devolver_prestamo(4,(now() at time zone 'America/Lima')::date)")
  const resultado = await consultar('PER-000001')
  assert.deepEqual(resultado.resumen, {
    prestamos_pendientes: 3,
    prestamos_atrasados: 1,
    max_dias_atraso: 2,
  })
  assert.deepEqual(
    resultado.prestamos_pendientes.map((p) => [
      p.ejemplar_id,
      p.dias_atraso,
      p.esta_atrasado,
    ]),
    [
      [1, 2, true],
      [2, 0, false],
      [3, 0, false],
    ],
  )
  assert.equal(resultado.prestamos_pendientes[0].titulo, 'Original')
  assert.equal(resultado.prestamos_pendientes[0].prestamo_id, 1)
  // La consulta no modifica préstamos ni devuelve libros por el hecho de escanear.
  assert.equal((await consultar('PER-000001')).resumen.prestamos_pendientes, 3)
})

test('una credencial inactiva se reconoce para informar al bibliotecario', async () => {
  await db.query('update personas set activo=false where id=1')
  const resultado = await consultar('PER-000001')
  assert.equal(resultado.persona.activo, false)
  await assert.rejects(prestar(), /no está activa/)
})

test('la migración se puede volver a aplicar', async () => {
  await db.exec('reset role;')
  await db.exec(migration)
  await db.exec(migracionUbicaciones)
  await db.exec(migracionExcel)
  await db.exec(migracionMejoras)
  await db.exec(migracionAmpliaciones)
  await db.exec(migracionArreglos)
  await db.exec(migracionUsuarios)
})

test('los días y atrasos usan el calendario de Lima', () => {
  assert.equal(fechaBiblioteca('2026-11-01T02:00:00Z'), '2026-10-31')
  assert.equal(fechaBiblioteca('2026-11-01T05:00:00Z'), '2026-11-01')
  assert.equal(fechaBiblioteca('2026-10-31'), '2026-10-31')
  assert.equal(diasEntreFechas('2026-10-31', fechaBiblioteca('2026-11-01T04:59:59Z')), 0)
  assert.equal(diasEntreFechas('2026-10-31', fechaBiblioteca('2026-11-01T05:00:00Z')), 1)
  assert.equal(instantePrestamo('2026-10-31'), '2026-10-31T12:00:00-05:00')
})

test('cada copia nueva guarda su ubicación y se puede compartir o separar', async () => {
  await db.query(
    'select * from agregar_ejemplares_distribuidos(1,array[1,1,2]::bigint[])',
  )
  assert.deepEqual(
    (await db.query('select ubicacion_id from ejemplares order by id')).rows.map(
      (e) => e.ubicacion_id,
    ),
    [1, 1, 1, 1, 2],
  )
  await editar(7, 7, ['Garcia'], [2, 1])
  assert.deepEqual(
    (await db.query('select ubicacion_id from ejemplares order by id')).rows.map(
      (e) => e.ubicacion_id,
    ),
    [1, 1, 1, 1, 2, 2, 1],
  )
})

test('ubicaciones ausentes o inexistentes revierten toda la creación y edición', async () => {
  await assert.rejects(
    db.query('select * from agregar_ejemplares_distribuidos(1,array[1,null]::bigint[])'),
    /ubicación/,
  )
  await assert.rejects(
    db.query('select * from agregar_ejemplares_distribuidos(1,array[1,999]::bigint[])'),
    /foreign key/,
  )
  await assert.rejects(
    db.query('insert into ejemplares(material_id) values(1)'),
    /ubicación/,
  )
  await assert.rejects(editar(4, 4, ['Otro'], [1]), /cantidad de copias/)
  await assert.rejects(editar(4, 4, ['Otro'], [1, 999]), /foreign key/)
  // El fallo ocurre DESPUÉS de insertar las copias, y aun así se revierte todo.
  await assert.rejects(editar(3, 4, ['Otro'], [2]), /disponibles_invalidos/)
  assert.equal((await db.query('select count(*)::int as n from ejemplares')).rows[0].n, 2)
  assert.equal(
    (await db.query('select titulo from materiales where id=1')).rows[0].titulo,
    'Original',
  )
  assert.equal((await db.query('select nombre from autores')).rows[0].nombre, 'García')
})

test('la RPC de lote exige ubicación y una copia existente se puede reubicar', async () => {
  await assert.rejects(
    db.query('select * from agregar_ejemplares(1,2,null)'),
    /ubicación/,
  )
  await db.query('select * from agregar_ejemplares(1,2,2)')
  await db.query('update ejemplares set ubicacion_id=2 where id=1')
  assert.equal(
    (await db.query('select ubicacion_id from ejemplares where id=1')).rows[0]
      .ubicacion_id,
    2,
  )
  await assert.rejects(
    db.query('update ejemplares set ubicacion_id=null where id=1'),
    /quitar la ubicación/,
  )
})

const filaExcel = (cambios = {}) => ({
  hoja: 'Inventario',
  fila: 2,
  titulo: 'Nuevo material',
  autores: ['MINEDU'],
  editorial: 'Editorial de prueba',
  cantidad: 2,
  anio: 2020,
  estante: 'A',
  nivel: 1,
  tipo: 'Libro',
  categoria: 'Comunicación',
  material_existente_id: null,
  originales: { titulo: 'Nuevo material', autor: 'Minedu' },
  ...cambios,
})
const importarExcel = (filas, hash = 'a'.repeat(64), equivalencias = []) =>
  db.query('select importar_inventario_excel($1,$2,$3::jsonb,$4::jsonb) as resultado', [
    hash,
    'inventario.xlsx',
    JSON.stringify(filas),
    JSON.stringify(equivalencias),
  ])

test('importa fichas y copias con ubicación, recuerda equivalencias y evita repetir el mismo archivo', async () => {
  const filas = [filaExcel(), filaExcel({ fila: 3, cantidad: 1, estante: 'B', nivel: 2 })]
  const primera = (
    await importarExcel(filas, undefined, [
      { campo: 'autor', origen: 'Minedu', destino: 'MINEDU' },
    ])
  ).rows[0].resultado
  assert.equal(primera.materiales_nuevos, 1)
  assert.equal(primera.ejemplares_creados, 3)
  assert.equal(primera.ya_importado, false)
  const segunda = (await importarExcel(filas)).rows[0].resultado
  assert.equal(segunda.ya_importado, true)
  assert.equal((await db.query('select count(*)::int as n from ejemplares')).rows[0].n, 5)
  assert.equal(
    (await db.query('select count(*)::int as n from importacion_filas')).rows[0].n,
    2,
  )
  const contexto = (await db.query('select contexto_importacion_excel() as resultado'))
    .rows[0].resultado
  assert.equal(contexto.equivalencias[0].destino, 'MINEDU')
  assert.equal(contexto.importaciones.length, 1)
})

test('una fila inválida revierte toda la importación, incluidas fichas, catálogos y el historial', async () => {
  await assert.rejects(
    importarExcel([filaExcel(), filaExcel({ fila: 3, nivel: 0 })]),
    /check constraint/,
  )
  assert.equal((await db.query('select count(*)::int as n from materiales')).rows[0].n, 1)
  assert.equal((await db.query('select count(*)::int as n from ejemplares')).rows[0].n, 2)
  assert.equal(
    (await db.query('select count(*)::int as n from importaciones_excel')).rows[0].n,
    0,
  )
  assert.equal(
    (await db.query('select count(*)::int as n from editoriales')).rows[0].n,
    0,
  )
  const respuesta = (await importarExcel([filaExcel()])).rows[0].resultado
  assert.equal(respuesta.ejemplares_creados, 2)
})

test('requiere confirmar las coincidencias del inventario y conserva los metadatos existentes', async () => {
  const fila = filaExcel({
    titulo: 'Original',
    editorial: null,
    anio: null,
    autores: ['Otro autor'],
  })
  await assert.rejects(importarExcel([fila]), /inventario cambió/)
  await importarExcel([{ ...fila, material_existente_id: 1 }])
  assert.equal((await db.query('select count(*)::int as n from materiales')).rows[0].n, 1)
  assert.equal(
    (await db.query('select count(*)::int as n from material_autores')).rows[0].n,
    1,
  )
  assert.equal(
    (await db.query('select nombre from autores where id=1')).rows[0].nombre,
    'García',
  )
})

test('la exportación incluye más de mil copias, todas las personas y permisos separados para usuarios', async () => {
  for (let i = 0; i < 3; i++) await db.query('select * from agregar_ejemplares(1,500,1)')
  const datos = (await db.query('select exportar_biblioteca_excel(false) as resultado'))
    .rows[0].resultado
  assert.equal(datos.ejemplares.length, 1502)
  assert.equal(datos.personas[0].codigo, 'PER-000001')
  assert.equal(datos.personas[0].dni, '12345678')
  assert.equal(datos.materiales[0].autores, 'García')
  assert.equal('usuarios' in datos, false)
  await db.exec(
    `reset role; update perfiles set rol='bibliotecario' where id='${admin}'; set role authenticated;`,
  )
  try {
    await assert.rejects(
      db.query('select exportar_biblioteca_excel(true)'),
      /Solo un administrador/,
    )
  } finally {
    await db.exec(
      `reset role; update perfiles set rol='admin' where id='${admin}'; set role authenticated;`,
    )
  }
})

test('rechaza metadatos incompatibles de filas destinadas a una misma ficha nueva', async () => {
  await assert.rejects(
    importarExcel([filaExcel(), filaExcel({ fila: 3, autores: ['Otro autor'] })]),
    /metadatos diferentes/,
  )
  assert.equal(
    (await db.query('select count(*)::int as n from importaciones_excel')).rows[0].n,
    0,
  )
  assert.equal((await db.query('select count(*)::int as n from materiales')).rows[0].n, 1)
  assert.equal((await db.query('select count(*)::int as n from ejemplares')).rows[0].n, 2)
})

const fila = async (sql, parametros) => (await db.query(sql, parametros)).rows[0]
const estadoCopia = async (id = 1) =>
  (await fila('select estado from ejemplares where id=$1', [id])).estado

test('renovar solo admite una fecha posterior a la actual y un préstamo abierto', async () => {
  await prestar()
  const renovar = (dias) =>
    db.query(
      `select renovar_prestamo(1,(now() at time zone 'America/Lima')::date + $1::int)`,
      [dias],
    )
  await assert.rejects(renovar(-1), /nueva fecha límite/)
  await renovar(7)
  await assert.rejects(renovar(7), /nueva fecha límite/)
  await renovar(14)
  assert.equal(
    (
      await fila(
        `select fecha_limite - (now() at time zone 'America/Lima')::date as dias from prestamos`,
      )
    ).dias,
    14,
  )
  await db.query(`select devolver_prestamo(1,(now() at time zone 'America/Lima')::date)`)
  await assert.rejects(renovar(30), /ya fue devuelto/)
})

test('anular libera la copia, conserva el registro y no se puede deshacer', async () => {
  await prestar()
  await assert.rejects(db.query(`select anular_prestamo(1,'  ')`), /motivo/)
  await db.query(`select anular_prestamo(1,'Persona equivocada')`)
  assert.equal(await estadoCopia(), 'disponible')
  const anulado = await fila('select * from prestamos')
  assert.equal(anulado.anulado_por, admin)
  assert.equal(anulado.motivo_anulacion, 'Persona equivocada')
  await assert.rejects(db.query(`select anular_prestamo(1,'Otra vez')`), /ya fue anulado/)
  await assert.rejects(
    db.query(
      'update prestamos set anulado_en=null,anulado_por=null,motivo_anulacion=null',
    ),
    /no se puede modificar/,
  )
  await assert.rejects(db.query('delete from prestamos'), /no se pueden eliminar/)
  const { r } = await fila('select exportar_biblioteca_excel(false) as r')
  assert.equal(r.prestamos[0].estado, 'Anulado')
  assert.equal(r.prestamos[0].motivo_anulacion, 'Persona equivocada')
})

test('anular lo ya devuelto no toca un préstamo posterior de la misma copia', async () => {
  await prestar()
  await db.query(`select devolver_prestamo(1,(now() at time zone 'America/Lima')::date)`)
  await prestar()
  await assert.rejects(
    db.query(
      `update prestamos set anulado_en=now(),motivo_anulacion='x',fecha_limite='2099-01-01' where id=1`,
    ),
    /no se puede modificar/,
  )
  await db.query(`select anular_prestamo(1,'Registro repetido')`)
  assert.equal(await estadoCopia(), 'prestado')
})

test('el máximo por persona cuenta también las copias del mismo préstamo', async () => {
  await db.query('update ajustes_prestamo set maximo_por_persona=1')
  await assert.rejects(
    db.query('insert into prestamos(ejemplar_id,persona_id) values(1,1),(2,1)'),
    (error) => error.code === 'BL001' && /1 material en préstamo/.test(error.message),
  )
  assert.equal(await estadoCopia(), 'disponible')
  await prestar(1)
  await assert.rejects(prestar(2), { code: 'BL001' })
  await db.query('update ajustes_prestamo set maximo_por_persona=null')
  await prestar(2)
})

test('el bloqueo por atraso solo actúa si está activado', async () => {
  await db.query(
    `insert into prestamos(ejemplar_id,persona_id,fecha_prestamo,fecha_limite)
     values(1,1,now() - interval '10 days',(now() - interval '5 days')::date)`,
  )
  await db.query('update ajustes_prestamo set bloquear_atrasados=true')
  await assert.rejects(prestar(2), { code: 'BL001' })
  await db.query('update ajustes_prestamo set bloquear_atrasados=false')
  await prestar(2)
})

test('un bibliotecario lee las reglas de préstamo pero no las cambia', async () => {
  await db.exec(
    `reset role; update perfiles set rol='bibliotecario'; set role authenticated;`,
  )
  try {
    assert.equal(
      (await db.query('update ajustes_prestamo set maximo_por_persona=3 returning id'))
        .rows.length,
      0,
    )
    assert.equal((await fila('select * from ajustes_prestamo')).maximo_por_persona, null)
  } finally {
    await db.exec(`reset role; update perfiles set rol='admin'; set role authenticated;`)
  }
})

test('eliminar un material borra sus copias, salvo que tenga historial', async () => {
  await db.query(`select eliminar_material(1)`)
  assert.equal((await fila('select count(*)::int n from ejemplares')).n, 0)
  assert.equal((await fila('select count(*)::int n from materiales')).n, 0)
  await db.query(
    `insert into materiales(titulo,tipo_material_id) values('Con historial',1)`,
  )
  await db.query('insert into ejemplares(material_id,ubicacion_id) values(2,1)')
  await prestar(3)
  await db.query(`select anular_prestamo(1,'Error')`)
  await assert.rejects(db.query('select eliminar_material(2)'), /material_con_historial/)
  assert.equal((await fila('select count(*)::int n from ejemplares')).n, 1)
})

test('una persona se elimina solo si nunca tuvo préstamos; su DNI se puede corregir', async () => {
  await db.query(`update personas set dni='11112222' where id=1`)
  assert.equal((await fila('select codigo from personas')).codigo, 'PER-000001')
  await prestar()
  await assert.rejects(db.query('delete from personas where id=1'), { code: '23503' })
  await db.query(
    `insert into personas(tipo_persona_id,nombres,apellido_paterno,dni) values(1,'Sin','Uso','33334444')`,
  )
  await assert.rejects(db.query(`update personas set dni='11112222' where id=2`), {
    code: '23505',
  })
  await db.query('delete from personas where id=2')
})

test('importar personas crea tipos, omite DNI registrados y guarda todo o nada', async () => {
  const persona = (dni, cambios = {}) => ({
    tipo: 'estudiante ',
    nombres: 'Luis',
    apellido_paterno: 'Soto',
    apellido_materno: '',
    dni,
    correo: '',
    ...cambios,
  })
  const importar = async (filas) =>
    (await fila('select importar_personas($1::jsonb) as r', [JSON.stringify(filas)])).r
  const lista = [
    persona('12345678'),
    persona('00000001'),
    persona('00000002', { tipo: 'Docente' }),
    persona('00000003', { tipo: 'DOCENTE' }),
  ]
  assert.deepEqual(await importar(lista), { creadas: 3, omitidas: 1 })
  assert.deepEqual(await importar(lista), { creadas: 0, omitidas: 4 })
  assert.equal((await fila('select count(*)::int n from tipos_persona')).n, 2)
  assert.equal(
    (await fila(`select nombres from personas where dni='12345678'`)).nombres,
    'Ana',
  )
  await assert.rejects(importar([persona('00000009'), persona('12')]))
  await assert.rejects(importar([persona('00000009'), persona('00000010', { tipo: '' })]))
  assert.equal(
    (await fila(`select count(*)::int n from personas where dni='00000009'`)).n,
    0,
  )
})

const insertarPersona = (nombres, dni, grado, seccion = 'A') =>
  db.query(
    `insert into personas(tipo_persona_id,nombres,apellido_paterno,dni,grado,seccion) values(1,$1,'Soto',$2,$3,$4)`,
    [nombres, dni, grado, seccion],
  )
const pasar = async (cambios) =>
  (await fila('select pasar_de_grado($1::jsonb) as r', [JSON.stringify(cambios)])).r

test('las personas se buscan por grado y sección, y sus datos se validan', async () => {
  await insertarPersona('Luis', '00000001', 8, 'B')
  await insertarPersona('Eva', '00000002', 8, 'A')
  const buscar = async (grado, seccion) =>
    (
      await fila(`select buscar_personas('',null,null,null,0,25,$1::smallint,$2) as r`, [
        grado,
        seccion,
      ])
    ).r
  assert.equal((await buscar(8, null)).total, 2)
  const { total, personas } = await buscar(8, ' b ')
  assert.deepEqual([total, personas[0].nombres, personas[0].seccion], [1, 'Luis', 'B'])
  await assert.rejects(insertarPersona('Mal', '00000003', 12))
  await assert.rejects(insertarPersona('Mal', '00000003', 1, 'b'))
  await assert.rejects(db.query(`update personas set celular='123' where id=1`))
  await db.query(`update personas set celular='987654321' where id=1`)
})

test('pasar de grado avanza a todos una sola vez y no desactiva a quien debe libros', async () => {
  await insertarPersona('Luis', '00000001', 10)
  await insertarPersona('Eva', '00000002', 11)
  await db.query('update personas set grado=11 where id=1')
  await prestar()
  // Luis también debe un libro, pero solo llega al último grado: no se cuenta.
  await db.query(`insert into prestamos(ejemplar_id,persona_id,fecha_prestamo)
    select e.id, p.id, now() from ejemplares e, personas p
    where e.id=2 and p.nombres='Luis'`)
  const cambios = [
    { origen: 10, destino: 11 },
    { origen: 11, destino: null },
  ]
  assert.deepEqual(await pasar(cambios), { cambiadas: 1, egresadas: 1, deudoras: 1 })
  const personas = (
    await db.query('select nombres, grado, activo from personas order by id')
  ).rows
  assert.deepEqual(personas, [
    { nombres: 'Ana', grado: 11, activo: true },
    { nombres: 'Luis', grado: 11, activo: true },
    { nombres: 'Eva', grado: 11, activo: false },
  ])
  assert.equal((await fila('select count(*)::int n from pases_grado')).n, 1)
  await assert.rejects(pasar([cambios[0], cambios[0]]), /repetido/)
  await assert.rejects(pasar([]), /qué grados/)
})

test('la lista de Excel acepta grado, sección y celular; sin ellos sigue funcionando', async () => {
  const base = { tipo: 'Alumno', nombres: 'Luis', apellido_paterno: 'Soto', correo: '' }
  await db.query('select importar_personas($1::jsonb)', [
    JSON.stringify([
      { ...base, dni: '00000001', grado: 9, seccion: ' c ', celular: '987654321' },
      { ...base, dni: '00000002' },
    ]),
  ])
  const personas = (
    await db.query(
      `select grado, seccion, celular from personas where apellido_paterno='Soto' order by dni`,
    )
  ).rows
  assert.deepEqual(personas, [
    { grado: 9, seccion: 'C', celular: '987654321' },
    { grado: null, seccion: null, celular: null },
  ])
})

test('el ISBN se guarda, completa fichas antiguas y no se pierde al editar', async () => {
  const registrar = (titulo, isbn) =>
    fila(`select * from registrar_material($1,1,p_isbn => $2)`, [titulo, isbn])
  const isbnDe = async (id) =>
    (await fila('select isbn from materiales where id=$1', [id])).isbn
  const nuevo = await registrar('Nuevo', '9786124258176')
  assert.equal(await isbnDe(nuevo.material_id), '9786124258176')
  assert.equal((await registrar('Original', '9780140328721')).ya_existia, true)
  assert.equal(await isbnDe(1), '9780140328721')
  await registrar('Original', '9786124258176')
  assert.equal(await isbnDe(1), '9780140328721')
  await editar(2, 2)
  assert.equal(await isbnDe(1), '9780140328721')
  const editarIsbn = (isbn) =>
    db.query(
      `select actualizar_material_con_ubicaciones(1,'Original',1,null,null,null,'{}',2,2,'{}',$1)`,
      [isbn],
    )
  await editarIsbn('')
  assert.equal(await isbnDe(1), null)
  await assert.rejects(editarIsbn('123'))
  // La versión anterior de la web no envía el ISBN.
  assert.equal(
    (await fila(`select * from registrar_material('Sin ISBN',1)`)).ya_existia,
    false,
  )
})

test('las reservas respetan el turno y se cierran al prestar', async () => {
  await insertarPersona('Luis', '00000001', 8)
  const reservar = (persona) => db.query('select reservar_material(1,$1)', [persona])
  const pendientes = async () => (await fila('select reservas_pendientes() as r')).r
  await reservar(2)
  await reservar(1)
  await assert.rejects(reservar(1), { code: 'BL001' })
  assert.deepEqual(
    (await pendientes()).map(({ nombres, turno, copias_disponibles }) => [
      nombres,
      turno,
      copias_disponibles.length,
    ]),
    [
      ['Luis', 1, 2],
      ['Ana', 2, 2],
    ],
  )
  await prestar()
  assert.deepEqual(
    (await pendientes()).map(({ nombres, turno }) => [nombres, turno]),
    [['Luis', 1]],
  )
  assert.equal(
    (await fila('select atendida from reservas where persona_id=1')).atendida,
    true,
  )
  await assert.rejects(reservar(1), /ya tiene una copia/)
  await db.query('select cancelar_reserva(1)')
  await assert.rejects(db.query('select cancelar_reserva(1)'), /ya no está pendiente/)
  assert.deepEqual(await pendientes(), [])
  // Reservar no impide eliminar a una persona registrada por error.
  await db.query('delete from personas where id=2')
})

test('hay un solo inventario abierto y cada copia cuenta una vez', async () => {
  await db.query('insert into inventarios default values')
  await assert.rejects(db.query('insert into inventarios default values'), {
    code: '23505',
  })
  const leer = (ubicacion) => db.query('select registrar_lectura(1,1,$1)', [ubicacion])
  await leer(1)
  await leer(2)
  assert.deepEqual(
    (await db.query('select ubicacion_id from inventario_lecturas')).rows,
    [{ ubicacion_id: 2 }],
  )
  await db.query('select terminar_inventario(1)')
  await assert.rejects(leer(1), { code: 'BL001' })
  await db.query('insert into inventarios default values')
})

test('sin iniciar sesión solo se ve el catálogo, y el administrador lo puede apagar', async () => {
  await prestar()
  await db.query(`select set_config('request.jwt.claim.sub','',false)`)
  await db.exec('reset role; set role anon')
  const catalogo = async () => (await fila('select catalogo_publico() as r')).r
  const [libro] = await catalogo()
  assert.deepEqual(libro, {
    id: 1,
    titulo: 'Original',
    tipo: 'Libro',
    categoria: null,
    editorial: null,
    anio: null,
    autores: ['García'],
    copias: 2,
    disponibles: 1,
  })
  for (const tabla of ['personas', 'prestamos', 'materiales', 'reservas', 'inventarios'])
    await assert.rejects(db.query(`select * from ${tabla}`), /permission denied/)
  for (const funcion of [
    'reservas_pendientes()',
    "pasar_de_grado('[]')",
    'buscar_personas()',
  ])
    await assert.rejects(db.query(`select ${funcion}`), /permission denied/)
  await db.exec(
    'reset role; update ajustes_prestamo set catalogo_publico=false; set role anon',
  )
  assert.equal(await catalogo(), null)
  await db.query(`select set_config('request.jwt.claim.sub',$1,false)`, [admin])
  await db.exec('reset role; set role authenticated')
  assert.equal((await catalogo()).length, 1)
})

test('el servidor puede guardar el perfil de un usuario nuevo', async () => {
  const nuevo = '00000000-0000-0000-0000-000000000009'
  await db.exec(`reset role; insert into auth.users values ('${nuevo}');
    set role service_role`)
  // Lo mismo que envía la función crear-usuario.
  const guardado = await fila(
    `insert into perfiles(id,nombre,rol,activo) values ($1,'Ana','bibliotecario',true)
     on conflict (id) do update set nombre=excluded.nombre, rol=excluded.rol, activo=excluded.activo
     returning nombre, rol, activo`,
    [nuevo],
  )
  await db.exec(`reset role; delete from auth.users where id='${nuevo}'`)
  assert.deepEqual(guardado, { nombre: 'Ana', rol: 'bibliotecario', activo: true })
})
