# Fixora: detalle técnico

- [Versión completa en local](#versión-completa-en-local)
- [Autenticación y roles](#autenticación-y-roles)
- [Endpoints](#endpoints)
- [Despliegue](#despliegue)
- [Pruebas](#pruebas)

Cada parte tiene además su propio README: [backend](../backend/README.md) y [frontend](../frontend/README.md).

## Versión completa en local

Necesitas dos terminales, una para el backend y otra para el frontend, y lo siguiente:

| Herramienta | Versión |
|---|---|
| JDK | 25. No compila con 17 ni 21 |
| Node.js | 22.22.3 o superior, o 24.15 o superior |
| Supabase | Un proyecto propio (base de datos y autenticación) |

### 1. Supabase (solo la primera vez)

Crea `backend/.env` a partir de `backend/.env.example` y completa `DB_PASSWORD` y
`SUPABASE_AUTH_API_KEY` con los datos de tu proyecto de Supabase:

```powershell
# Windows (PowerShell)
Copy-Item backend/.env.example backend/.env
```

```bash
# macOS / Linux
cp backend/.env.example backend/.env
```

El `.env` no se sube a Git. Después, en `backend/src/main/resources/application.properties`,
reemplaza por los de tu proyecto estos cuatro valores, que apuntan al proyecto original:

- `spring.datasource.url`
- `spring.datasource.username`
- `spring.security.oauth2.resourceserver.jwt.issuer-uri`
- `supabase.auth.url`

Las tablas se crean solas en el primer arranque (`spring.jpa.hibernate.ddl-auto=update`).
Para cargar datos de ejemplo, ejecuta [`backend/scripts/seed-demo.sql`](../backend/scripts/seed-demo.sql) en el SQL
Editor de Supabase. **Antes de insertar, vacía todas las tablas y no se puede deshacer:** úsalo solo en una base nueva.

### 2. Backend

El proyecto incluye un **lanzador** que detecta el JDK 25 automáticamente, así no
depende de cómo esté configurado `JAVA_HOME`:

**Windows (PowerShell o CMD):**

```powershell
cd backend
.\run.cmd
```

**macOS / Linux:**

```bash
cd backend
./run.sh
```

> Alternativa: `.\run.ps1` (PowerShell) o, manualmente con `JAVA_HOME` apuntando al
> JDK 25, `.\mvnw.cmd spring-boot:run` (Windows) / `./mvnw spring-boot:run` (macOS/Linux).

La API queda en `http://localhost:8080` y Swagger UI en
`http://localhost:8080/swagger-ui/index.html`.

### 3. Frontend

```bash
cd frontend
npm install
npm start
```

Abre `http://localhost:4200`. El frontend apunta a `http://localhost:8080/api`
(configurable en `frontend/src/environments/environment.ts`).

> Si ves un error del tipo `class file has wrong version ...`, cambiaste de JDK y
> quedó basura en `target/`. Ejecuta `.\mvnw.cmd clean` (Windows) o `./mvnw clean`
> (macOS/Linux) y vuelve a arrancar.

## Autenticación y roles

El login se realiza vía `POST /api/auth/login` (Supabase Auth). El par
`access_token` + `refresh_token` se guarda en el navegador; el *interceptor* de Angular
adjunta el access token a cada petición y, ante un `401`, renueva la sesión con
`POST /api/auth/refresh` y reintenta la petición una sola vez.

### Recuperación de contraseña

1. El usuario pulsa **¿Olvidaste tu contraseña?** en el login. El frontend llama a
   `POST /api/auth/recover`, que pide a Supabase el correo de recuperación.
2. Supabase redirige al enlace configurado en `app.password-recovery-url`
   (`http://localhost:4200/restablecer` por defecto) con el `access_token` en el
   fragmento de la URL.
3. La página `/restablecer` envía el token y la nueva contraseña a
   `POST /api/auth/reset-password`, que actualiza la cuenta en Supabase.

> La URL de redirección debe estar autorizada en **Supabase Dashboard →
> Authentication → URL Configuration → Redirect URLs**. En producción define
> `APP_PASSWORD_RECOVERY_URL` con la URL real del frontend.

| Rol | Permisos principales |
|---|---|
| `USER` | Crear incidencias y comentarios; editar solo lo suyo (sin cambiar estado). Lectura general. |
| `TECNICO` | Todo lo del USER + gestionar incidencias (cambiar estado), mantenimientos e historial. |
| `ADMIN` | Control total: catálogos (técnicos, infraestructuras, categorías), usuarios y eliminaciones. |

### Crear el primer administrador

El registro público crea usuarios `USER`. Para la primera cuenta `ADMIN`:

1. En **Supabase Dashboard → Authentication → Users → Add user**, crea el correo
   del administrador y marca **Auto Confirm User**.
2. En **Supabase Dashboard → SQL Editor**, ejecuta
   [`backend/scripts/seed-admin.sql`](../backend/scripts/seed-admin.sql) cambiando el
   correo por el real. El script inserta/promueve la fila local con `rol = 'ADMIN'`.
3. Inicia sesión en FIXORA con esa cuenta.

> Es necesario crear también la fila en `usuarios`: el backend resuelve el rol
> desde esa tabla local, no desde el token de Supabase.

## Endpoints

Todos bajo `/api` (requieren JWT), excepto `/api/auth/*`:

| Módulo | Ruta | Escritura |
|---|---|---|
| Auth | `/api/auth/register`, `/api/auth/login`, `/api/auth/refresh`, `/api/auth/recover`, `/api/auth/reset-password`, `/api/auth/me` | público / autenticado (`me`, `logout`) |
| Usuarios | `/api/usuarios` | `ADMIN` |
| Técnicos | `/api/tecnicos` | `ADMIN` |
| Infraestructuras | `/api/infraestructuras` | `ADMIN` |
| Categorías | `/api/categorias-infraestructura` | `ADMIN` |
| Incidencias | `/api/incidencias` | `POST` cualquiera; `PUT` dueño/`TECNICO`/`ADMIN`; `DELETE` `ADMIN` |
| Comentarios | `/api/comentarios-incidencia` | `POST` cualquiera; `PUT` dueño/`ADMIN`; `DELETE` `ADMIN` |
| Historial | `/api/historial-estados` | `POST` `ADMIN`/`TECNICO`; `PUT`/`DELETE` `ADMIN` |
| Mantenimientos | `/api/mantenimientos` | `POST` `ADMIN`; `PUT` `ADMIN`/`TECNICO`; `DELETE` `ADMIN` |
| Materiales | `/api/materiales-usados` | `POST`/`PUT` `ADMIN`/`TECNICO`; `DELETE` `ADMIN` |

## Despliegue

### Demo

Es un sitio estático, sin backend. En Render se publica con esta configuración:

| Campo | Valor |
|---|---|
| Build command | `cd frontend && npm ci && npm run build:demo` |
| Publish directory | `frontend/dist/fixora-frontend/browser` |
| Redirects/Rewrites | `/*` a `/index.html`, acción `Rewrite` |

### Versión completa

Hay dos formas de publicar el frontend; elige según dónde aloques cada parte.

### Opción A: mismo origen

Compilas Angular, sirves el `dist/` estático y dejas que un proxy inverso
(Nginx, Caddy...) reenvíe `/api` hacia Spring Boot. Así **no hay CORS** y
basta con poner `apiBaseUrl: '/api'` en `environment.prod.ts`.

```bash
cd frontend
npm run build       # genera dist/fixora-frontend/browser
```

Ejemplo de configuración de Nginx:

```nginx
server {
  listen 80;
  server_name fixora.midominio.com;

  # API de Spring Boot
  location /api/ {
    proxy_pass http://localhost:8080/api/;
    proxy_set_header Host $host;
  }

  # App Angular compilada (SPA: cualquier ruta devuelve index.html)
  location / {
    root /var/www/fixora/browser;
    try_files $uri /index.html;
  }
}
```

### Opción B: orígenes distintos (la configuración actual)

Si el frontend queda en un servicio aparte (Vercel, Netlify, Firebase
Hosting...), el backend debe aceptar ese origen por CORS **y** el frontend debe
apuntar a la API absoluta:

1. En `frontend/src/environments/environment.prod.ts`, cambia
   `apiBaseUrl` a la URL pública de la API,
   p. ej. `'https://mi-api.example.com/api'`.
2. En el `.env` (o variables de entorno) del servidor del backend:

```properties
APP_CORS_ALLOWED_ORIGINS=https://mi-frontend.example.com,http://localhost:4200
```

> La autenticación viaja en el header `Authorization` (la app no usa cookies de
> sesión), así que no hace falta habilitar credenciales en CORS.

En ambos casos deja el `.env` del servidor apuntando al mismo proyecto de
Supabase y verifica con Swagger que la API de producción responde.

## Pruebas

```bash
cd frontend
npm run test:ci    # Vitest
npm run build      # compilación de producción, con strict y strictTemplates
```

```bash
cd backend
./mvnw test        # JUnit y MockMvc; usa la base de datos configurada en .env
```
