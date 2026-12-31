-- Ejecutar DESPUÉS de las ampliaciones. No cambia datos: corrige dos funciones.
begin;

-- "rosa condori" y "condori rosa" encuentran a Condori Quispe, Rosa Elena: cada palabra
-- puede estar en cualquier parte del nombre, el código, el DNI o el correo.
create or replace function public.buscar_personas(
  p_buscar text default '', p_tipo bigint default null, p_activo boolean default null,
  p_correo boolean default null, p_pagina integer default 0, p_tamano integer default 25,
  p_grado smallint default null, p_seccion text default null
)
returns jsonb language plpgsql stable set search_path = public as $$
declare
  v_resultado jsonb;
  v_palabras text[] := array(
    select public.normalizar_texto(palabra)
    from regexp_split_to_table(btrim(coalesce(p_buscar, '')), '\s+') palabra
  );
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
    cross join lateral (select public.normalizar_texto(
      concat_ws(' ', p.codigo, p.nombres, p.apellido_paterno, p.apellido_materno, p.dni, p.correo)
    ) as texto) b
    where (p_tipo is null or p.tipo_persona_id = p_tipo)
      and (p_activo is null or p.activo = p_activo)
      and (p_correo is null or (nullif(btrim(p.correo), '') is not null) = p_correo)
      and (p_grado is null or p.grado = p_grado)
      and (nullif(btrim(p_seccion), '') is null or p.seccion = upper(btrim(p_seccion)))
      and not exists (select 1 from unnest(v_palabras) palabra where position(palabra in b.texto) = 0)
  ), pagina as (
    select * from filtradas order by apellido_paterno, apellido_materno, nombres, id
    limit p_tamano offset (p_pagina::bigint * p_tamano)
  ) select jsonb_build_object('total', (select count(*) from filtradas),
    'personas', coalesce((select jsonb_agg(to_jsonb(pagina)) from pagina), '[]'::jsonb)) into v_resultado;
  return v_resultado;
end $$;

-- El aviso final cuenta solo a quienes terminaron y siguen activos porque deben libros.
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
  -- Antes de mover a nadie: después también estarían los recién llegados a ese grado.
  select count(*) into v_deudoras
    from jsonb_to_recordset(p_cambios) as c(origen smallint, destino smallint)
    join public.personas p on p.grado = c.origen and p.activo
    where c.destino is null and exists (
      select 1 from public.prestamos pr where pr.persona_id = p.id and pr.fecha_devolucion is null
    );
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
  insert into public.pases_grado(cambiadas, egresadas) values (v_cambiadas, v_egresadas);
  return jsonb_build_object('cambiadas', v_cambiadas, 'egresadas', v_egresadas, 'deudoras', v_deudoras);
end $$;

notify pgrst, 'reload schema';
commit;
