# Edge Functions de usuarios

`crear-usuario`: función segura de Supabase para que los administradores creen cuentas de nuevos usuarios (admin o bibliotecario) sin exponer la clave `service_role` en el frontend.

`cambiar-contrasena`: permite que un administrador ponga una contraseña nueva a otro usuario. Ambas comparten las comprobaciones de `../_shared/administrador.ts`.

## Despliegue en Supabase

Para desplegarlas en tu proyecto Supabase:

```bash
supabase functions deploy crear-usuario
supabase functions deploy cambiar-contrasena
```

Las variables `SUPABASE_URL`, `SUPABASE_ANON_KEY` y `SUPABASE_SERVICE_ROLE_KEY` se inyectan automáticamente en el entorno de Supabase Edge Functions.
