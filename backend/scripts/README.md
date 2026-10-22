# Scripts de base de datos

## `seed-admin.sql`

Crea o promueve el primer usuario `ADMIN` de FIXORA.

### Pasos

1. En **Supabase Dashboard → Authentication → Users → Add user**, crea el
   correo del administrador y marca **Auto Confirm User**.
2. Abre **Supabase Dashboard → SQL Editor**.
3. Edita `seed-admin.sql` y cambia `admin@fixora.com` por el correo real.
4. Ejecuta el script.
5. Inicia sesión en FIXORA con esa cuenta.

### ¿Por qué hace falta el script?

El backend no guarda contraseñas: la autenticación la resuelve Supabase Auth.
Pero el **rol** se lee de la tabla local `usuarios`. Si el usuario se crea solo
en Supabase y no existe la fila local, el JWT no tendrá `ROLE_ADMIN` y
`/api/auth/me` fallará.

El script es idempotente: si la fila ya existe, solo actualiza el rol a
`ADMIN`.
