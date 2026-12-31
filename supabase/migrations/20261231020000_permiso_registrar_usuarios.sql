-- Ejecutar DESPUÉS de los arreglos del testeo. No cambia datos.
-- La función crear-usuario guarda el nombre y el rol con service_role, la clave que solo
-- existe en el servidor. Sin este permiso responde "No se pudo crear el perfil".
begin;
grant select, insert, update on table public.perfiles to service_role;
commit;
