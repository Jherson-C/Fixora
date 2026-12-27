# FIXORA — Gestión de Incidencias y Mantenimiento

Sistema web para la **gestión y seguimiento de incidencias y mantenimiento de infraestructura tecnológica**. Centraliza el registro de infraestructuras, incidencias, mantenimientos y técnicos, con una API REST segura y una interfaz web que consume esos servicios.

---

## 📦 Estructura del repositorio (monorepo)

```text
Fixora-Backend/
├─ backend/     → API REST (Java 25 + Spring Boot 4 + PostgreSQL/Supabase)
├─ frontend/    → Aplicación web (Angular 22 + Tailwind CSS 4)
├─ .gitignore
└─ README.md
```

---

## 🏗️ Arquitectura

```text
Angular (frontend)  ──HTTP/REST (JWT)──►  Spring Boot (backend)  ──JPA──►  PostgreSQL / Supabase
```

---

## 🚀 Tecnologías

| Capa | Tecnologías |
|---|---|
| Backend | Java, Spring Boot 4, Spring Web MVC, Spring Data JPA, Spring Security, OAuth2 Resource Server (JWT), Maven |
| Frontend | Angular 22 (standalone, signals), TypeScript, RxJS, Reactive Forms, Tailwind CSS 4 |
| Base de datos | PostgreSQL (Supabase) |
| Auth | Supabase Auth (JWT) + roles locales `USER` / `TECNICO` / `ADMIN` |
| Herramientas | Git, GitHub, Postman, Swagger UI |

---

## ✅ Requisitos previos

| Herramienta | Versión | Cómo verificar |
|---|---|---|
| **JDK** | **25 (obligatorio)** | `java -version` debe mostrar `25.x` y `JAVA_HOME` debe apuntar a ese JDK |
| **Node.js** | **22.22.3+ o 24.15+** | `node -v` — Node 20 **no** es compatible con Angular 22 |
| **npm** | 10+ (viene con Node) | `npm -v` |
| **Git** | cualquiera | `git --version` |
| **Supabase** | proyecto/credenciales | cada integrante necesita `backend/.env` |

> ⚠️ El backend de T1 se desarrolló con **Java 25**: no compila con JDK 17 ni 21.
> El lanzador (`run.ps1` / `run.sh`) busca el JDK 25 por ti, así que basta con tenerlo
> instalado. Si prefieres arrancar con Maven a mano, fija `JAVA_HOME` al JDK 25
> (en Windows: `setx JAVA_HOME "C:\Program Files\Java\jdk-25.0.1"` y abrir una terminal nueva).

---

## 🎮 Demo sin servidor

La demo funciona solo en el navegador: no necesita backend, base de datos ni Supabase.

```bash
cd frontend
npm install
npm run start:demo   # http://localhost:4200
npm run build:demo   # genera dist/fixora-frontend/browser
```

- Se entra con un clic como **Admin**, **Técnico** o **Usuario**.
- `frontend/src/app/demo` simula la API con los permisos y reglas de negocio del backend, sobre los
  datos de ejemplo de `backend/scripts/seed-demo.sql`.
- Los cambios se guardan en el navegador de cada visitante; **Reiniciar demo** los borra.
- Al publicarla como sitio estático, cualquier ruta debe devolver `index.html`.

---

## ▶️ Cómo ejecutar

> Necesitas **dos terminales**: una para el backend y otra para el frontend.

### 0) Credenciales de base de datos (solo la primera vez)

Cada integrante debe crear `backend/.env` a partir de `backend/.env.example` con las
credenciales del proyecto Supabase:

```powershell
# Windows (PowerShell)
Copy-Item backend/.env.example backend/.env
```

```bash
# macOS / Linux
cp backend/.env.example backend/.env
```

> 🔒 El `.env` real **no está en Git** (contiene credenciales). Pídeselo al responsable
> del equipo o usa las credenciales compartidas del proyecto.

### 1) Backend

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

### 2) Frontend

```bash
cd frontend
npm install
npm start
```

Abre `http://localhost:4200`. El frontend apunta a `http://localhost:8080/api`
(configurable en `frontend/src/environments/environment.ts`).

> 🧹 Si ves un error del tipo `class file has wrong version ...`, cambiaste de JDK y
> quedó basura en `target/`. Ejecuta `.\mvnw.cmd clean` (Windows) o `./mvnw clean`
> (macOS/Linux) y vuelve a arrancar.

> 🧨 Si en Windows aparece `No se puede sobrescribir la variable HOME`, tu copia de
> `backend/run.ps1` es anterior al arreglo: usaba `$home`, una variable reservada y de
> solo lectura de PowerShell. Actualiza con `git pull` o cambia `$home` por `$jdkPath`
> en ese archivo. Si luego dice `No se encontro un JDK 25`, instálalo desde
> https://adoptium.net/temurin/releases/?version=25 (el proyecto no compila con JDK 17/21).

---

## 🔐 Autenticación y roles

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
   [`backend/scripts/seed-admin.sql`](backend/scripts/seed-admin.sql) cambiando el
   correo por el real. El script inserta/promueve la fila local con `rol = 'ADMIN'`.
3. Inicia sesión en FIXORA con esa cuenta.

> Es necesario crear también la fila en `usuarios`: el backend resuelve el rol
> desde esa tabla local, no desde el token de Supabase.

---

## 🌐 Endpoints principales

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

---

## 🖥️ Módulos de la interfaz web

- **Login / Registro**: una sola pantalla con pestañas, validación en vivo, medidor de
  fuerza de contraseña y una demo animada del ciclo de vida de una incidencia.
- **Dashboard** (Centro de Mando): indicadores con mini gráficos, un panel según el rol
  (atención requerida, mis órdenes o mis incidencias), actividad de los últimos 14 días,
  incidencias por categoría y por estado, estado de los activos y bitácora reciente.
- **Incidencias**: listado paginado con pestañas por estado, búsqueda y filtros que viven
  en la URL (`/incidencias?estado=ABIERTA`, se pueden compartir), detalle con comentarios
  e historial, y alta/edición en modal.
- **Infraestructura**: inventario de activos con indicadores, filtros, paginación y CRUD.
- **Mantenimientos**: órdenes con técnico e incidencia asignados y materiales usados.
- **Usuarios** y **Técnicos**: solo `ADMIN` (guard `rolGuard('ADMIN')` en la ruta y
  `@PreAuthorize` en el backend). El alta de usuarios crea la credencial en Supabase y
  luego aplica el rol.
- **Configuración**: perfil, apariencia (modo claro/oscuro y densidad de tablas),
  categorías de infraestructura, catálogo de estados y permisos por rol.

### Diseño e interacción

- Identidad visual propia: paneles de vidrio esmerilado en índigo/violeta con el verde
  del "núcleo" como acento, en modo claro y oscuro.
- Animaciones: transición entre páginas con desenfoque, una píldora en el menú lateral
  que sigue al cursor, títulos que se escriben letra a letra, cifras con dígitos que
  ruedan y gráficos que se dibujan al entrar en pantalla.
- Todas las animaciones se desactivan si el sistema tiene activado **reducir movimiento**.

Incluye componentes reutilizables (`app-tabla`, paginador, modal y drawer accesibles,
badge de estado, tarjeta KPI, gráficos SVG propios, diálogo de confirmación, toasts,
estados vacíos) y validación de formularios en el frontend, incluido un validador cruzado
de fechas.

---

## 🚀 Despliegue (semana 8)

Hay dos formas de publicar el frontend; elige según dónde aloques cada parte.

### Opción A · Frontend y API en el mismo origen (recomendada)

Compilas Angular, sirves el `dist/` estático y dejas que un proxy inverso
(Nginx, Caddy...) reenvíe `/api` hacia Spring Boot. Así **no hay CORS** y
`environment.prod.ts` (`apiBaseUrl: '/api'`) funciona sin cambios.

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

### Opción B · Frontend y API en orígenes distintos

Si el frontend queda en un servicio aparte (Vercel, Netlify, Firebase
Hosting...), el backend debe aceptar ese origen por CORS **y** el frontend debe
apuntar a la API absoluta:

1. En `frontend/src/environments/environment.prod.ts`, cambia
   `apiBaseUrl` a la URL pública de la API,
   p. ej. `'https://fixora-api.onrender.com/api'`.
2. En el `.env` (o variables de entorno) del servidor del backend:

```properties
APP_CORS_ALLOWED_ORIGINS=https://fixora.vercel.app,http://localhost:4200
```

> La autenticación viaja en el header `Authorization` (la app no usa cookies de
> sesión), así que no hace falta habilitar credenciales en CORS.

En ambos casos deja el `.env` del servidor apuntando al mismo proyecto de
Supabase y verifica con Swagger que la API de producción responde.

---

## 🧪 Calidad y verificación

```bash
cd frontend
npm run build      # compilación de producción (strict + strictTemplates)
npm run test:ci    # pruebas unitarias/de rutas con Vitest (una pasada)
```

- TypeScript en modo `strict` y plantillas con `strictTemplates`.
- Build de producción con `fileReplacements` (`environment.prod.ts`).
- Los errores HTTP se muestran una sola vez desde el `errorInterceptor`.

---

## 🎓 Proyecto académico

Desarrollado con fines académicos para el curso de Soluciones Web.
