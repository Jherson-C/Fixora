# FIXORA — Gestión de Incidencias y Mantenimiento

Sistema web para la **gestión y seguimiento de incidencias y mantenimiento de infraestructura tecnológica**. Centraliza el registro de infraestructuras, incidencias, mantenimientos y técnicos, con una API REST segura y una interfaz web que consume esos servicios.

---

## 📦 Estructura del repositorio (monorepo)

```text
Fixora-Backend/
├─ backend/     → API REST (Java 25 + Spring Boot 4 + PostgreSQL/Supabase)
├─ frontend/    → Aplicación web (Angular 22 + Bootstrap 5)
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
| Frontend | Angular 22 (standalone), TypeScript, RxJS, Reactive Forms, Bootstrap 5 |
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

El login se realiza vía `POST /api/auth/login` (Supabase Auth). El token JWT se adjunta
automáticamente a cada petición con un *interceptor* de Angular.

| Rol | Permisos principales |
|---|---|
| `USER` | Crear incidencias y comentarios; editar solo lo suyo (sin cambiar estado). Lectura general. |
| `TECNICO` | Todo lo del USER + gestionar incidencias (cambiar estado), mantenimientos e historial. |
| `ADMIN` | Control total: catálogos (técnicos, infraestructuras, categorías), usuarios y eliminaciones. |

---

## 🌐 Endpoints principales

Todos bajo `/api` (requieren JWT), excepto `/api/auth/*`:

| Módulo | Ruta | Escritura |
|---|---|---|
| Auth | `/api/auth/register`, `/api/auth/login`, `/api/auth/me` | público / autenticado (`me`) |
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

- **Login / Registro** con validación y manejo de errores.
- **Dashboard** (Centro de Mando Operativo): KPIs, incidencias en curso, estado de servicios,
  distribución de incidencias y bitácora de eventos.
- **Incidencias**: listado, búsqueda y CRUD con formulario modal.
- **Infraestructura**: inventario de activos con KPIs, filtros y CRUD.
- **Mantenimientos**: gestión y CRUD con asignación de técnico e incidencia.
- **Técnicos**, **Categorías** y **Usuarios**: CRUD de catálogos (según rol). El alta de
  usuarios crea la credencial en Supabase y luego aplica el rol seleccionado.

Incluye componentes reutilizables (`app-tabla`, modal accesible, badge de estado, tarjeta
KPI, diálogo de confirmación, notificaciones/toasts, spinner) y validación de formularios en
el frontend, incluido un validador cruzado de fechas.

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
