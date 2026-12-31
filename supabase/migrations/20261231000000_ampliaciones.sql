-- Ejecutar DESPUÉS de las mejoras del bibliotecario. No elimina datos.
-- Grado y sección, ISBN, reservas, inventario por escaneo y consulta pública.
-- Los parámetros nuevos son opcionales: la versión anterior de la web sigue funcionando.
begin;

-- ---------- 1. Salón y celular de las personas ----------
-- El grado es un solo número: 1 a 6 es primaria y 7 a 11 es 1.° a 5.° de secundaria.
-- Así, pasar de grado es sumar uno.
alter table public.personas add column if not exists grado smallint;
alter table public.personas add column if not exists seccion text;
alter table public.personas add column if not exists celular text;
alter table public.personas drop constraint if exists personas_grado_valido;
alter table public.personas add constraint personas_grado_valido check (grado between 1 and 11);
alter table public.personas drop constraint if exists personas_seccion_valida;
alter table public.personas add constraint personas_seccion_valida check (
  seccion = upper(btrim(seccion)) and length(seccion) between 1 and 20
);
alter table public.personas drop constraint if exists personas_celular_valido;
alter table public.personas add constraint personas_celular_valido check (celular ~ '^9[0-9]{8}$');

-- Cambia la lista de parámetros: hay que quitar la anterior para que no queden dos.
drop function if exists public.buscar_personas(text,bigint,boolean,boolean,integer,integer);
create or replace function public.buscar_personas(
  p_buscar text default '', p_tipo bigint default null, p_activo boolean default null,
  p_correo boolean default null, p_pagina integer default 0, p_tamano integer default 25,
  p_grado smallint default null, p_seccion text default null
)
returns jsonb language plpgsql stable set search_path = public as $$
declare v_resultado jsonb;
begin
  if public.rol_actual() is null then raise exception 'Sin permiso'; end if;
  if p_pagina is null or p_pagina < 0 or p_tamano is null or p_tamano < 1 or p_tamano > 100 then
    raise exception 'Paginación inválida';
  end if;
  with filtradas as (
    select p.id, p.codigo, p.tipo_persona_id, p.nombres, p.apellido_paterno, p.apellido_materno,
      p.dni, p.correo, p.activo, p.grado, p.seccion, p.celular, t.nombre as tipo_persona,
      (select count(*) from public.prestamos pr where pr.persona_id = p.id and pr.fecha_devolucion is null) as prestamos_activos
    from public.personas p join public.tipos_persona t on t.id = p.tipo_persona_id
    where (p_tipo is null or p.tipo_persona_id = p_tipo)
      and (p_activo is null or p.activo = p_activo)
      and (p_correo is null or (nullif(btrim(p.correo), '') is not null) = p_correo)
      and (p_grado is null or p.grado = p_grado)
      and (nullif(btrim(p_seccion), '') is null or p.seccion = upper(btrim(p_seccion)))
      and position(public.normalizar_texto(coalesce(p_buscar, '')) in
        public.normalizar_texto(concat_ws(' ', p.codigo, p.nombres, p.apellido_paterno, p.apellido_materno, p.dni, p.correo))) > 0
  ), pagina as (
    select * from filtradas order by apellido_paterno, apellido_materno, nombres, id
    limit p_tamano offset (p_pagina::bigint * p_tamano)
  ) select jsonb_build_object('total', (select count(*) from filtradas),
    'personas', coalesce((select jsonb_agg(to_jsonb(pagina)) from pagina), '[]'::jsonb)) into v_resultado;
  return v_resultado;
end $$;

create or replace function public.consultar_credencial(p_codigo text)
returns jsonb language plpgsql stable set search_path = public as $$
declare
  v_persona public.personas;
  v_tipo text;
  v_hoy date := (now() at time zone 'America/Lima')::date;
  v_codigo text := upper(btrim(coalesce(p_codigo, ''), E' \t\r\n'));
  v_resultado jsonb;
begin
  if public.rol_actual() is null then raise exception 'Sin permiso'; end if;
  select * into v_persona from public.personas where codigo = v_codigo;
  if not found then return null; end if;
  select nombre into v_tipo from public.tipos_persona where id = v_persona.tipo_persona_id;
  with pendientes as (
    select p.id as prestamo_id, e.id as ejemplar_id, e.codigo as codigo_ejemplar,
      m.id as material_id, m.titulo,
      (p.fecha_prestamo at time zone 'America/Lima')::date as fecha_prestamo,
      p.fecha_limite,
      coalesce(p.fecha_limite < v_hoy, false) as esta_atrasado,
      case when p.fecha_limite is null then 0 else greatest(0, v_hoy - p.fecha_limite) end as dias_atraso
    from public.prestamos p
    join public.ejemplares e on e.id = p.ejemplar_id
    join public.materiales m on m.id = e.material_id
    where p.persona_id = v_persona.id and p.fecha_devolucion is null
  ) select jsonb_build_object(
    'persona', jsonb_build_object(
      'id', v_persona.id, 'codigo', v_persona.codigo,
      'nombres', v_persona.nombres, 'apellido_paterno', v_persona.apellido_paterno,
      'apellido_materno', v_persona.apellido_materno, 'dni', v_persona.dni,
      'tipo_persona_id', v_persona.tipo_persona_id, 'tipo_persona', v_tipo,
      'activo', v_persona.activo, 'grado', v_persona.grado,
      'seccion', v_persona.seccion, 'celular', v_persona.celular
    ),
    'resumen', jsonb_build_object(
      'prestamos_pendientes', count(*),
      'prestamos_atrasados', count(*) filter(where esta_atrasado),
      'max_dias_atraso', coalesce(max(dias_atraso), 0)
    ),
    'prestamos_pendientes', coalesce(
      jsonb_agg(to_jsonb(pendientes) order by fecha_limite nulls last, prestamo_id), '[]'::jsonb
    )
  ) into v_resultado from pendientes;
  return v_resultado;
end $$;

create or replace function public.importar_personas(p_filas jsonb)
returns jsonb language plpgsql set search_path = public as $$
declare v_total integer; v_creadas integer;
begin
  if public.rol_actual() is null then raise exception 'Sin permiso'; end if;
  if p_filas is null or jsonb_typeof(p_filas) <> 'array' then
    raise exception 'Lista de personas inválida';
  end if;
  v_total := jsonb_array_length(p_filas);
  if v_total < 1 or v_total > 5000 then
    raise exception 'La lista debe tener entre 1 y 5.000 personas';
  end if;
  insert into public.tipos_persona(nombre)
    select distinct on (public.normalizar_texto(f.tipo)) btrim(f.tipo)
    from jsonb_to_recordset(p_filas) as f(tipo text)
    on conflict (nombre_norm) do nothing;
  insert into public.personas(tipo_persona_id, nombres, apellido_paterno, apellido_materno,
      dni, correo, grado, seccion, celular)
    select t.id, btrim(f.nombres), btrim(f.apellido_paterno),
      nullif(btrim(f.apellido_materno), ''), btrim(f.dni), nullif(btrim(f.correo), ''),
      f.grado, upper(nullif(btrim(f.seccion), '')), nullif(btrim(f.celular), '')
    from jsonb_to_recordset(p_filas) as f(
      tipo text, nombres text, apellido_paterno text, apellido_materno text, dni text, correo text,
      grado smallint, seccion text, celular text
    ) left join public.tipos_persona t on t.nombre_norm = public.normalizar_texto(f.tipo)
    on conflict (dni) do nothing;
  get diagnostics v_creadas = row_count;
  return jsonb_build_object('creadas', v_creadas, 'omitidas', v_total - v_creadas);
end $$;

-- ---------- 2. Pasar de grado ----------
create table if not exists public.pases_grado (
  id         bigint generated always as identity primary key,
  hecho_en   timestamptz not null default now(),
  hecho_por  uuid default auth.uid() references auth.users(id),
  cambiadas  integer not null,
  egresadas  integer not null
);

-- p_cambios: [{"origen": 7, "destino": 8}, {"origen": 11, "destino": null}]. Sin destino,
-- egresan: quedan inactivas, salvo quien todavía debe materiales. Todo ocurre a la vez,
-- por eso nadie avanza dos grados.
create or replace function public.pasar_de_grado(p_cambios jsonb)
returns jsonb language plpgsql set search_path = public as $$
declare v_cambiadas integer; v_egresadas integer; v_deudoras integer;
begin
  if public.rol_actual() is null then raise exception 'Sin permiso'; end if;
  if p_cambios is null or jsonb_typeof(p_cambios) <> 'array' or jsonb_array_length(p_cambios) = 0 then
    raise exception 'Indica qué grados cambian';
  end if;
  if exists (
    select 1 from jsonb_to_recordset(p_cambios) as c(origen smallint, destino smallint)
    group by c.origen having count(*) > 1 or c.origen is null
  ) then raise exception 'Un grado está repetido'; end if;
  with cambios as (
    select * from jsonb_to_recordset(p_cambios) as c(origen smallint, destino smallint)
  ), movidas as (
    update public.personas p
    set grado = coalesce(c.destino, p.grado), activo = c.destino is not null
    from cambios c
    where p.activo and p.grado = c.origen and (c.destino is not null or not exists (
      select 1 from public.prestamos pr where pr.persona_id = p.id and pr.fecha_devolucion is null
    ))
    returning p.activo
  )
  select count(*) filter (where activo), count(*) filter (where not activo)
    into v_cambiadas, v_egresadas from movidas;
  select count(*) into v_deudoras
    from jsonb_to_recordset(p_cambios) as c(origen smallint, destino smallint)
    join public.personas p on p.grado = c.origen and p.activo
    where c.destino is null and exists (
      select 1 from public.prestamos pr where pr.persona_id = p.id and pr.fecha_devolucion is null
    );
  insert into public.pases_grado(cambiadas, egresadas) values (v_cambiadas, v_egresadas);
  return jsonb_build_object('cambiadas', v_cambiadas, 'egresadas', v_egresadas, 'deudoras', v_deudoras);
end $$;

-- ---------- 3. ISBN: el código de la editorial ----------
-- No es único a propósito: la misma edición pudo registrarse antes en dos fichas.
alter table public.materiales add column if not exists isbn text;
alter table public.materiales drop constraint if exists materiales_isbn_valido;
alter table public.materiales add constraint materiales_isbn_valido check (isbn ~ '^97[89][0-9]{10}$');
create index if not exists materiales_isbn_idx on public.materiales(isbn);

drop function if exists public.registrar_material(text,bigint,bigint,text,smallint,text[]);
create or replace function public.registrar_material(
  p_titulo           text,
  p_tipo_material_id bigint,
  p_categoria_id     bigint   default null,
  p_editorial        text     default null,
  p_anio             smallint default null,
  p_autores          text[]   default '{}',
  p_isbn             text     default null
)
returns table (material_id bigint, ya_existia boolean)
language plpgsql
set search_path = public
as $$
declare
  v_editorial_id bigint;
  v_material_id  bigint;
  v_autor        text;
  v_autor_id     bigint;
  v_orden        smallint := 0;
begin
  if public.rol_actual() is null then
    raise exception 'Sin permiso';
  end if;

  if p_editorial is not null and btrim(p_editorial) <> '' then
    insert into editoriales (nombre) values (btrim(p_editorial)) on conflict do nothing;
    select id into v_editorial_id
      from editoriales where nombre_norm = normalizar_texto(p_editorial);
  end if;

  select m.id into v_material_id
    from materiales m
   where m.titulo_norm = normalizar_texto(p_titulo)
     and m.editorial_id is not distinct from v_editorial_id
     and m.anio_publicacion is not distinct from p_anio;

  if found then
    -- Completa el ISBN de una ficha antigua; nunca reemplaza uno ya guardado.
    update materiales m set isbn = p_isbn where m.id = v_material_id and m.isbn is null and p_isbn is not null;
    return query select v_material_id, true;
    return;
  end if;

  begin
    insert into materiales (titulo, tipo_material_id, categoria_id, editorial_id, anio_publicacion, isbn)
    values (btrim(p_titulo), p_tipo_material_id, p_categoria_id, v_editorial_id, p_anio, nullif(p_isbn, ''))
    returning id into v_material_id;
  exception when unique_violation then   -- otro usuario lo creó justo ahora
    select m.id into v_material_id
      from materiales m
     where m.titulo_norm = normalizar_texto(p_titulo)
       and m.editorial_id is not distinct from v_editorial_id
       and m.anio_publicacion is not distinct from p_anio;
    return query select v_material_id, true;
    return;
  end;

  foreach v_autor in array coalesce(p_autores, '{}') loop
    continue when btrim(v_autor) = '';
    insert into autores (nombre) values (btrim(v_autor)) on conflict do nothing;
    select id into v_autor_id from autores where nombre_norm = normalizar_texto(v_autor);
    v_orden := v_orden + 1;
    insert into material_autores (material_id, autor_id, orden)
    values (v_material_id, v_autor_id, v_orden) on conflict do nothing;
  end loop;

  return query select v_material_id, false;
end;
$$;

drop function if exists public.actualizar_material_con_ubicaciones(bigint,text,bigint,bigint,text,smallint,text[],integer,integer,bigint[]);
create or replace function public.actualizar_material_con_ubicaciones(
  p_material_id bigint, p_titulo text, p_tipo_material_id bigint,
  p_categoria_id bigint, p_editorial text, p_anio smallint, p_autores text[],
  p_cantidad_total integer, p_cantidad_disponibles integer, p_ubicaciones_nuevas bigint[],
  p_isbn text default null
)
returns void language plpgsql set search_path = public as $$
declare v_actual integer; v_nuevas integer;
begin
  if public.rol_actual() is null then raise exception 'Sin permiso'; end if;
  perform 1 from public.materiales where id = p_material_id for update;
  if not found then raise exception 'Material no encontrado'; end if;
  perform id from public.ejemplares where material_id = p_material_id order by id for update;
  select count(*) into v_actual from public.ejemplares
    where material_id = p_material_id and estado <> 'baja';
  v_nuevas := greatest(0, p_cantidad_total - v_actual);
  if coalesce(cardinality(p_ubicaciones_nuevas), 0) <> v_nuevas then
    raise exception 'La cantidad de copias cambió o faltan ubicaciones; actualiza el material y revisa cada copia nueva';
  end if;
  if v_nuevas > 0 then
    perform public.agregar_ejemplares_distribuidos(p_material_id, p_ubicaciones_nuevas);
  end if;
  perform public.actualizar_material(
    p_material_id, p_titulo, p_tipo_material_id, p_categoria_id, p_editorial,
    p_anio, p_autores, p_cantidad_total, p_cantidad_disponibles
  );
  -- Sin el dato se conserva el ISBN; vacío lo quita.
  if p_isbn is not null then
    update public.materiales set isbn = nullif(p_isbn, '') where id = p_material_id;
  end if;
end $$;

-- ---------- 4. Reservas ----------
create table if not exists public.reservas (
  id             bigint generated always as identity primary key,
  material_id    bigint not null references public.materiales(id) on delete cascade,
  persona_id     bigint not null references public.personas(id) on delete cascade,
  creada_en      timestamptz not null default now(),
  registrada_por uuid default auth.uid() references auth.users(id),
  cerrada_en     timestamptz,
  atendida       boolean not null default false,
  check (not atendida or cerrada_en is not null)
);
create unique index if not exists reservas_una_por_persona
  on public.reservas(material_id, persona_id) where cerrada_en is null;

create or replace function public.reservar_material(p_material_id bigint, p_persona_id bigint)
returns bigint language plpgsql set search_path = public as $$
declare v_id bigint;
begin
  if public.rol_actual() is null then raise exception 'Sin permiso'; end if;
  if not exists (select 1 from public.personas where id = p_persona_id and activo) then
    raise exception 'La persona no está activa' using errcode = 'BL001';
  end if;
  if not exists (
    select 1 from public.ejemplares where material_id = p_material_id and estado in ('disponible', 'prestado', 'en_reparacion')
  ) then
    raise exception 'Este material no tiene copias que se puedan esperar.' using errcode = 'BL001';
  end if;
  if exists (
    select 1 from public.prestamos p join public.ejemplares e on e.id = p.ejemplar_id
    where p.persona_id = p_persona_id and e.material_id = p_material_id and p.fecha_devolucion is null
  ) then
    raise exception 'Esta persona ya tiene una copia de este material.' using errcode = 'BL001';
  end if;
  insert into public.reservas(material_id, persona_id) values (p_material_id, p_persona_id)
    on conflict (material_id, persona_id) where cerrada_en is null do nothing returning id into v_id;
  if v_id is null then
    raise exception 'Esta persona ya reservó este material.' using errcode = 'BL001';
  end if;
  return v_id;
end $$;

create or replace function public.cancelar_reserva(p_reserva_id bigint)
returns void language plpgsql set search_path = public as $$
begin
  if public.rol_actual() is null then raise exception 'Sin permiso'; end if;
  update public.reservas set cerrada_en = now() where id = p_reserva_id and cerrada_en is null;
  if not found then raise exception 'La reserva ya no está pendiente'; end if;
end $$;

-- Prestar el material a quien lo reservó cierra su reserva.
create or replace function public.atender_reserva()
returns trigger language plpgsql set search_path = public as $$
begin
  update public.reservas r set cerrada_en = now(), atendida = true
  from public.ejemplares e
  where e.id = new.ejemplar_id and r.material_id = e.material_id
    and r.persona_id = new.persona_id and r.cerrada_en is null;
  return null;
end $$;
drop trigger if exists trg_atender_reserva on public.prestamos;
create trigger trg_atender_reserva after insert on public.prestamos
for each row execute function public.atender_reserva();

-- El turno es el orden de llegada para cada material.
create or replace function public.reservas_pendientes()
returns jsonb language plpgsql stable set search_path = public as $$
begin
  if public.rol_actual() is null then raise exception 'Sin permiso'; end if;
  return coalesce((select jsonb_agg(to_jsonb(f) order by f.creada_en, f.id) from (
    select r.id, r.creada_en, r.material_id, m.titulo,
      row_number() over (partition by r.material_id order by r.creada_en, r.id) as turno,
      (select coalesce(jsonb_agg(e.codigo order by e.id), '[]') from public.ejemplares e
        where e.material_id = r.material_id and e.estado = 'disponible') as copias_disponibles,
      p.id as persona_id, p.codigo, p.nombres, p.apellido_paterno, p.apellido_materno,
      p.dni, t.nombre as tipo_persona, p.grado, p.seccion, p.celular
    from public.reservas r
    join public.materiales m on m.id = r.material_id
    join public.personas p on p.id = r.persona_id and p.activo
    join public.tipos_persona t on t.id = p.tipo_persona_id
    where r.cerrada_en is null
  ) f), '[]'::jsonb);
end $$;

-- ---------- 5. Inventario por escaneo ----------
create table if not exists public.inventarios (
  id           bigint generated always as identity primary key,
  iniciado_en  timestamptz not null default now(),
  iniciado_por uuid default auth.uid() references auth.users(id),
  cerrado_en   timestamptz
);
-- Uno a la vez: varias personas pueden escanear en el mismo.
create unique index if not exists inventarios_uno_abierto
  on public.inventarios((true)) where cerrado_en is null;

create table if not exists public.inventario_lecturas (
  inventario_id bigint not null references public.inventarios(id) on delete cascade,
  ejemplar_id   bigint not null references public.ejemplares(id) on delete cascade,
  ubicacion_id  bigint not null references public.ubicaciones(id),
  leido_en      timestamptz not null default now(),
  leido_por     uuid default auth.uid() references auth.users(id),
  primary key (inventario_id, ejemplar_id)
);

-- Volver a leer una copia deja el último lugar donde se la vio.
create or replace function public.registrar_lectura(p_inventario_id bigint, p_ejemplar_id bigint, p_ubicacion_id bigint)
returns void language plpgsql set search_path = public as $$
begin
  if public.rol_actual() is null then raise exception 'Sin permiso'; end if;
  perform 1 from public.inventarios where id = p_inventario_id and cerrado_en is null for share;
  if not found then
    raise exception 'Este inventario ya se terminó. Recarga la página.' using errcode = 'BL001';
  end if;
  insert into public.inventario_lecturas(inventario_id, ejemplar_id, ubicacion_id)
    values (p_inventario_id, p_ejemplar_id, p_ubicacion_id)
    on conflict (inventario_id, ejemplar_id) do update
      set ubicacion_id = excluded.ubicacion_id, leido_en = now(), leido_por = auth.uid();
end $$;

create or replace function public.terminar_inventario(p_inventario_id bigint)
returns void language plpgsql set search_path = public as $$
begin
  if public.rol_actual() is null then raise exception 'Sin permiso'; end if;
  update public.inventarios set cerrado_en = now() where id = p_inventario_id and cerrado_en is null;
  if not found then raise exception 'Este inventario ya se terminó'; end if;
end $$;

-- ---------- 6. Consulta pública del catálogo ----------
-- Solo libros: nunca personas, préstamos, códigos ni notas. El administrador puede apagarla.
alter table public.ajustes_prestamo add column if not exists catalogo_publico boolean not null default true;

create or replace function public.catalogo_publico()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if public.rol_actual() is null and not (select a.catalogo_publico from public.ajustes_prestamo a) then
    return null;
  end if;
  return coalesce((select jsonb_agg(to_jsonb(f) order by f.titulo, f.id) from (
    select m.id, m.titulo, t.nombre as tipo, c.nombre as categoria, e.nombre as editorial,
      m.anio_publicacion as anio,
      coalesce((select jsonb_agg(a.nombre order by ma.orden, a.id) from public.material_autores ma
        join public.autores a on a.id = ma.autor_id where ma.material_id = m.id), '[]') as autores,
      count(x.id) as copias, count(x.id) filter (where x.estado = 'disponible') as disponibles
    from public.materiales m
    join public.tipos_material t on t.id = m.tipo_material_id
    left join public.categorias c on c.id = m.categoria_id
    left join public.editoriales e on e.id = m.editorial_id
    join public.ejemplares x on x.material_id = m.id and x.estado in ('disponible', 'prestado', 'en_reparacion')
    group by m.id, t.nombre, c.nombre, e.nombre
  ) f), '[]'::jsonb);
end $$;

-- ---------- 7. La exportación incluye los datos nuevos ----------
create or replace function public.exportar_biblioteca_excel(p_incluir_usuarios boolean default false)
returns jsonb language plpgsql stable set search_path = public as $$
declare v_resultado jsonb;
begin
  if public.rol_actual() is null then raise exception 'Sin permiso'; end if;
  if p_incluir_usuarios and public.rol_actual()<>'admin' then raise exception 'Solo un administrador puede exportar los usuarios del sistema'; end if;
  select jsonb_build_object(
    'materiales',coalesce((select jsonb_agg(to_jsonb(m) order by m.id) from (
      select m.id,m.titulo,t.nombre as tipo,c.nombre as categoria,e.nombre as editorial,m.anio_publicacion as anio,m.isbn,m.notas,m.created_at as creado_en,m.updated_at as actualizado_en,
        coalesce((select string_agg(a.nombre,' / ' order by ma.orden,a.id) from material_autores ma join autores a on a.id=ma.autor_id where ma.material_id=m.id),'') as autores,
        (select count(*) from ejemplares x where x.material_id=m.id) as copias_totales,
        (select count(*) from ejemplares x where x.material_id=m.id and x.estado<>'baja') as copias_activas,
        (select count(*) from ejemplares x where x.material_id=m.id and x.estado='disponible') as disponibles
      from materiales m join tipos_material t on t.id=m.tipo_material_id left join categorias c on c.id=m.categoria_id left join editoriales e on e.id=m.editorial_id
    ) m),'[]'),
    'ejemplares',coalesce((select jsonb_agg(to_jsonb(e) order by e.id) from (
      select e.id,e.codigo,e.material_id,m.titulo,e.estado,u.estante,u.nivel,e.observaciones,e.created_at as creado_en
      from ejemplares e join materiales m on m.id=e.material_id left join ubicaciones u on u.id=e.ubicacion_id
    ) e),'[]'),
    'personas',coalesce((select jsonb_agg(to_jsonb(p) order by p.id) from (
      select p.id,p.codigo,p.nombres,p.apellido_paterno,p.apellido_materno,p.dni,p.correo,t.nombre as tipo,p.grado,p.seccion,p.celular,p.activo,p.created_at as creado_en,
        (select count(*) from prestamos pr where pr.persona_id=p.id and pr.fecha_devolucion is null) as prestamos_pendientes
      from personas p join tipos_persona t on t.id=p.tipo_persona_id
    ) p),'[]'),
    'prestamos',coalesce((select jsonb_agg(to_jsonb(p) order by p.id) from (
      select pr.id,e.codigo as ejemplar,m.titulo,p.codigo as credencial,concat_ws(' ',p.nombres,p.apellido_paterno,p.apellido_materno) as persona,p.dni,
        pr.fecha_prestamo,pr.fecha_limite,pr.fecha_devolucion,pr.observaciones,pr.registrado_por,pr.motivo_anulacion,
        case when pr.fecha_limite is null or pr.anulado_en is not null then 0 else greatest(0,(coalesce(pr.fecha_devolucion,now()) at time zone 'America/Lima')::date-pr.fecha_limite) end as dias_atraso,
        case when pr.anulado_en is not null then 'Anulado' when pr.fecha_devolucion is not null then 'Devuelto' when pr.fecha_limite<(now() at time zone 'America/Lima')::date then 'Atrasado' else 'Pendiente' end as estado
      from prestamos pr join ejemplares e on e.id=pr.ejemplar_id join materiales m on m.id=e.material_id join personas p on p.id=pr.persona_id
    ) p),'[]'),
    'reservas',coalesce((select jsonb_agg(to_jsonb(r) order by r.id) from (
      select r.id,m.titulo,p.codigo as credencial,concat_ws(' ',p.nombres,p.apellido_paterno,p.apellido_materno) as persona,
        r.creada_en as fecha_reserva,r.cerrada_en as fecha_cierre,
        case when r.cerrada_en is null then 'Pendiente' when r.atendida then 'Atendida' else 'Cancelada' end as estado
      from reservas r join materiales m on m.id=r.material_id join personas p on p.id=r.persona_id
    ) r),'[]'),
    'categorias',coalesce((select jsonb_agg(jsonb_build_object('id',id,'nombre',nombre) order by id) from categorias),'[]'),
    'tipos_material',coalesce((select jsonb_agg(jsonb_build_object('id',id,'nombre',nombre) order by id) from tipos_material),'[]'),
    'editoriales',coalesce((select jsonb_agg(jsonb_build_object('id',id,'nombre',nombre) order by id) from editoriales),'[]'),
    'autores',coalesce((select jsonb_agg(jsonb_build_object('id',id,'nombre',nombre) order by id) from autores),'[]'),
    'ubicaciones',coalesce((select jsonb_agg(jsonb_build_object('id',id,'estante',estante,'nivel',nivel) order by id) from ubicaciones),'[]'),
    'tipos_persona',coalesce((select jsonb_agg(jsonb_build_object('id',id,'nombre',nombre) order by id) from tipos_persona),'[]'),
    'importaciones',coalesce((select jsonb_agg(to_jsonb(i) order by fecha) from importaciones_excel i),'[]'),
    'equivalencias',coalesce((select jsonb_agg(to_jsonb(e) order by campo,origen_clave) from equivalencias_importacion e),'[]'),
    'origen_importacion',coalesce((select jsonb_agg(to_jsonb(f) order by id) from importacion_filas f),'[]')
  ) into v_resultado;
  if p_incluir_usuarios then
    v_resultado := v_resultado || jsonb_build_object('usuarios',coalesce((select jsonb_agg(to_jsonb(p)) from perfiles p),'[]'));
  end if;
  return v_resultado;
end $$;

-- ---------- 8. Permisos ----------
do $$
declare t text;
begin
  foreach t in array array['pases_grado', 'reservas', 'inventarios', 'inventario_lecturas'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists personal_biblioteca on public.%I', t);
    execute format(
      'create policy personal_biblioteca on public.%I for all to authenticated
         using (public.rol_actual() is not null)
         with check (public.rol_actual() is not null)', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update on public.%I to authenticated', t);
  end loop;
end $$;
grant usage, select on all sequences in schema public to authenticated;

revoke all on function
  public.buscar_personas(text,bigint,boolean,boolean,integer,integer,smallint,text),
  public.pasar_de_grado(jsonb),
  public.registrar_material(text,bigint,bigint,text,smallint,text[],text),
  public.actualizar_material_con_ubicaciones(bigint,text,bigint,bigint,text,smallint,text[],integer,integer,bigint[],text),
  public.reservar_material(bigint,bigint), public.cancelar_reserva(bigint), public.reservas_pendientes(),
  public.registrar_lectura(bigint,bigint,bigint), public.terminar_inventario(bigint),
  public.catalogo_publico()
from public, anon;
grant execute on function
  public.buscar_personas(text,bigint,boolean,boolean,integer,integer,smallint,text),
  public.pasar_de_grado(jsonb),
  public.registrar_material(text,bigint,bigint,text,smallint,text[],text),
  public.actualizar_material_con_ubicaciones(bigint,text,bigint,bigint,text,smallint,text[],integer,integer,bigint[],text),
  public.reservar_material(bigint,bigint), public.cancelar_reserva(bigint), public.reservas_pendientes(),
  public.registrar_lectura(bigint,bigint,bigint), public.terminar_inventario(bigint),
  public.catalogo_publico()
to authenticated;
-- Lo único que puede usar quien no inició sesión.
grant usage on schema public to anon;
grant execute on function public.catalogo_publico() to anon;
notify pgrst, 'reload schema';
commit;
