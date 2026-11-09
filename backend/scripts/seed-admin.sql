-- ============================================================
-- FIXORA · Crear / promover el primer administrador
-- ============================================================
--
-- REQUISITO PREVIO
--   1. Crea el usuario en Supabase:
--      Dashboard > Authentication > Users > Add user
--      Marca "Auto Confirm User" para poder iniciar sesión de inmediato.
--   2. Usa el mismo correo (en minúsculas) en este script.
--
-- EJECUCIÓN
--   Supabase Dashboard > SQL Editor > pega este archivo y ejecuta.
--   Cambia 'admin@fixora.com' por el correo real del administrador.
--
-- IMPORTANTE
--   No basta con crear el usuario en Supabase Auth: el backend resuelve el
--   rol desde la tabla local `usuarios`. Sin esta fila, el token no tendrá
--   ROLE_ADMIN y /api/auth/me responderá que el usuario no existe.
-- ============================================================

INSERT INTO usuarios (nombre, correo, rol)
VALUES ('Administrador FIXORA', 'admin@fixora.com', 'ADMIN')
ON CONFLICT (correo)
DO UPDATE SET rol = 'ADMIN';

-- Verificación: debe devolver una fila con rol ADMIN.
SELECT id, nombre, correo, rol
FROM usuarios
WHERE correo = 'admin@fixora.com';
