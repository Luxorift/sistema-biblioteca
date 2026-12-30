-- Ejecutar DESPUÉS de la importación y exportación de Excel. No elimina datos.
-- Renovar y anular préstamos, reglas opcionales de préstamo, carga de personas
-- desde Excel y eliminación de fichas registradas por error.
begin;

-- ---------- 1. Reglas opcionales de préstamo ----------
-- Una sola fila. Sin máximo y sin bloqueo, la biblioteca funciona como antes.
create table if not exists public.ajustes_prestamo (
  id                 boolean primary key default true check (id),
  maximo_por_persona integer check (maximo_por_persona between 1 and 100),
  bloquear_atrasados boolean not null default false
);
insert into public.ajustes_prestamo(id) values(true) on conflict do nothing;

alter table public.ajustes_prestamo enable row level security;
drop policy if exists ajustes_leer on public.ajustes_prestamo;
create policy ajustes_leer on public.ajustes_prestamo for select to authenticated
  using (public.rol_actual() is not null);
drop policy if exists ajustes_cambiar on public.ajustes_prestamo;
create policy ajustes_cambiar on public.ajustes_prestamo for update to authenticated
  using (public.rol_actual() = 'admin') with check (public.rol_actual() = 'admin');
grant select, update on public.ajustes_prestamo to authenticated;

-- ---------- 2. Anulación: el registro se conserva, pero deja de contar ----------
-- Al anular también se cierra el préstamo (fecha_devolucion). Así, todo lo que ya busca
-- préstamos abiertos sigue funcionando y la copia vuelve a quedar disponible.
alter table public.prestamos add column if not exists anulado_en timestamptz;
alter table public.prestamos add column if not exists anulado_por uuid references auth.users(id);
alter table public.prestamos add column if not exists motivo_anulacion text;
alter table public.prestamos drop constraint if exists prestamos_anulacion_completa;
alter table public.prestamos add constraint prestamos_anulacion_completa check (
  (anulado_en is null and anulado_por is null and motivo_anulacion is null)
  or (anulado_en is not null and fecha_devolucion is not null and btrim(motivo_anulacion) <> '')
);

create or replace function public.validar_prestamo()
returns trigger language plpgsql set search_path = public as $$
declare
  v_activo boolean; v_estado public.estado_ejemplar; v_ajustes public.ajustes_prestamo;
  v_abiertos integer; v_hoy date := (now() at time zone 'America/Lima')::date;
begin
  if tg_op = 'DELETE' then
    raise exception 'Los préstamos forman parte del historial y no se pueden eliminar';
  end if;
  if tg_op = 'UPDATE' then
    if (new.ejemplar_id, new.persona_id, new.fecha_prestamo, new.registrado_por)
       is distinct from (old.ejemplar_id, old.persona_id, old.fecha_prestamo, old.registrado_por) then
      raise exception 'No se puede cambiar la identidad de un préstamo registrado';
    end if;
    -- Lo devuelto solo admite anularse una vez, sin tocar ningún otro dato.
    if old.fecha_devolucion is not null and new is distinct from old and (
      old.anulado_en is not null or new.anulado_en is null or
      (new.fecha_limite, new.fecha_devolucion, new.observaciones)
        is distinct from (old.fecha_limite, old.fecha_devolucion, old.observaciones)
    ) then
      raise exception 'Un préstamo devuelto no se puede modificar';
    end if;
  else
    if new.fecha_devolucion is not null then
      raise exception 'Un préstamo nuevo debe estar pendiente';
    end if;
    -- Bloquear la persona evita prestar mientras otra sesión la desactiva o le presta.
    select activo into v_activo from public.personas where id = new.persona_id for update;
    if not coalesce(v_activo, false) then raise exception 'La persona no está activa'; end if;
    select * into v_ajustes from public.ajustes_prestamo;
    -- El código BL001 indica que el mensaje se puede mostrar tal cual al bibliotecario.
    if v_ajustes.maximo_por_persona is not null then
      select count(*) into v_abiertos from public.prestamos
      where persona_id = new.persona_id and fecha_devolucion is null;
      if v_abiertos >= v_ajustes.maximo_por_persona then
        raise exception 'Esta persona no puede tener más de % en préstamo a la vez.',
          case v_ajustes.maximo_por_persona when 1 then '1 material'
            else v_ajustes.maximo_por_persona || ' materiales' end
          using errcode = 'BL001';
      end if;
    end if;
    if v_ajustes.bloquear_atrasados and exists (
      select 1 from public.prestamos where persona_id = new.persona_id
        and fecha_devolucion is null and fecha_limite < v_hoy
    ) then
      raise exception 'Esta persona tiene materiales atrasados. Debe devolverlos antes de llevarse otro.'
        using errcode = 'BL001';
    end if;
    select estado into v_estado from public.ejemplares where id = new.ejemplar_id for update;
    if v_estado is distinct from 'disponible'::public.estado_ejemplar then
      raise exception 'El ejemplar no está disponible para préstamo';
    end if;
  end if;
  if new.fecha_prestamo is null or (new.fecha_prestamo at time zone 'America/Lima')::date > v_hoy then
    raise exception 'La fecha de préstamo no puede ser futura';
  end if;
  if new.fecha_limite < (new.fecha_prestamo at time zone 'America/Lima')::date then
    raise exception 'La fecha límite no puede ser anterior al préstamo';
  end if;
  if new.fecha_devolucion is not null and (
    new.fecha_devolucion < new.fecha_prestamo or
    (new.fecha_devolucion at time zone 'America/Lima')::date > v_hoy
  ) then raise exception 'Fecha de devolución inválida'; end if;
  return new;
end $$;

create or replace function public.anular_prestamo(p_prestamo_id bigint, p_motivo text)
returns bigint language plpgsql set search_path = public as $$
declare v_prestamo public.prestamos;
begin
  if public.rol_actual() is null then raise exception 'Sin permiso'; end if;
  if nullif(btrim(p_motivo), '') is null or length(p_motivo) > 300 then
    raise exception 'Escribe el motivo de la anulación (máximo 300 letras)';
  end if;
  select * into v_prestamo from public.prestamos where id = p_prestamo_id for update;
  if not found or v_prestamo.anulado_en is not null then
    raise exception 'El préstamo ya fue anulado o no está disponible';
  end if;
  update public.prestamos set
    fecha_devolucion = coalesce(fecha_devolucion, greatest(now(), fecha_prestamo)),
    anulado_en = now(), anulado_por = auth.uid(), motivo_anulacion = btrim(p_motivo)
  where id = p_prestamo_id;
  return p_prestamo_id;
end $$;

-- ---------- 3. Renovación ----------
create or replace function public.renovar_prestamo(p_prestamo_id bigint, p_fecha_limite date)
returns bigint language plpgsql set search_path = public as $$
declare v_prestamo public.prestamos;
begin
  if public.rol_actual() is null then raise exception 'Sin permiso'; end if;
  select * into v_prestamo from public.prestamos where id = p_prestamo_id for update;
  if not found or v_prestamo.fecha_devolucion is not null then
    raise exception 'El préstamo ya fue devuelto o no está disponible';
  end if;
  if p_fecha_limite is null or p_fecha_limite < (now() at time zone 'America/Lima')::date
    or p_fecha_limite <= v_prestamo.fecha_limite then
    raise exception 'La nueva fecha límite debe ser posterior a la actual y no puede haber pasado';
  end if;
  update public.prestamos set fecha_limite = p_fecha_limite where id = p_prestamo_id;
  return p_prestamo_id;
end $$;

-- ---------- 4. Eliminar una ficha registrada por error ----------
-- Solo si ninguna de sus copias se prestó nunca. El origen de la importación se conserva.
alter table public.importacion_filas alter column material_id drop not null;
alter table public.importacion_filas drop constraint if exists importacion_filas_material_id_fkey;
alter table public.importacion_filas add constraint importacion_filas_material_id_fkey
  foreign key (material_id) references public.materiales(id) on delete set null;

create or replace function public.eliminar_material(p_material_id bigint)
returns void language plpgsql set search_path = public as $$
begin
  if public.rol_actual() is null then raise exception 'Sin permiso'; end if;
  perform 1 from public.materiales where id = p_material_id for update;
  if not found then raise exception 'Material no encontrado'; end if;
  perform id from public.ejemplares where material_id = p_material_id order by id for update;
  if exists (
    select 1 from public.prestamos p join public.ejemplares e on e.id = p.ejemplar_id
    where e.material_id = p_material_id
  ) then raise exception 'material_con_historial'; end if;
  delete from public.ejemplares where material_id = p_material_id;
  delete from public.materiales where id = p_material_id;
end $$;

-- ---------- 5. Carga de personas desde Excel ----------
-- Todo o nada. Un DNI ya registrado se omite: repetir el archivo no duplica ni reemplaza.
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
  insert into public.personas(tipo_persona_id, nombres, apellido_paterno, apellido_materno, dni, correo)
    select t.id, btrim(f.nombres), btrim(f.apellido_paterno),
      nullif(btrim(f.apellido_materno), ''), btrim(f.dni), nullif(btrim(f.correo), '')
    from jsonb_to_recordset(p_filas) as f(
      tipo text, nombres text, apellido_paterno text, apellido_materno text, dni text, correo text
    ) left join public.tipos_persona t on t.nombre_norm = public.normalizar_texto(f.tipo)
    on conflict (dni) do nothing;
  get diagnostics v_creadas = row_count;
  return jsonb_build_object('creadas', v_creadas, 'omitidas', v_total - v_creadas);
end $$;

-- ---------- 6. La exportación distingue los préstamos anulados ----------
create or replace function public.exportar_biblioteca_excel(p_incluir_usuarios boolean default false)
returns jsonb language plpgsql stable set search_path = public as $$
declare v_resultado jsonb;
begin
  if public.rol_actual() is null then raise exception 'Sin permiso'; end if;
  if p_incluir_usuarios and public.rol_actual()<>'admin' then raise exception 'Solo un administrador puede exportar los usuarios del sistema'; end if;
  select jsonb_build_object(
    'materiales',coalesce((select jsonb_agg(to_jsonb(m) order by m.id) from (
      select m.id,m.titulo,t.nombre as tipo,c.nombre as categoria,e.nombre as editorial,m.anio_publicacion as anio,m.notas,m.created_at as creado_en,m.updated_at as actualizado_en,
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
      select p.id,p.codigo,p.nombres,p.apellido_paterno,p.apellido_materno,p.dni,p.correo,t.nombre as tipo,p.activo,p.created_at as creado_en,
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

revoke all on function public.anular_prestamo(bigint,text) from public;
revoke all on function public.renovar_prestamo(bigint,date) from public;
revoke all on function public.eliminar_material(bigint) from public;
revoke all on function public.importar_personas(jsonb) from public;
grant execute on function public.anular_prestamo(bigint,text) to authenticated;
grant execute on function public.renovar_prestamo(bigint,date) to authenticated;
grant execute on function public.eliminar_material(bigint) to authenticated;
grant execute on function public.importar_personas(jsonb) to authenticated;
notify pgrst, 'reload schema';
commit;
