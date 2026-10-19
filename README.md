# FIXORA — Gestión de Incidencias y Mantenimiento

Sistema web para la **gestión y seguimiento de incidencias y mantenimiento de infraestructura tecnológica**. Centraliza el registro de infraestructuras, incidencias, mantenimientos y técnicos, con una API REST segura y una interfaz web que consume esos servicios.

> **T2 · Soluciones Web** — Integración del frontend Angular con el backend Spring Boot (T1).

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

- **JDK 17 o superior** (el `pom.xml` apunta a Java 25; con JDK 17 usa `-Dmaven.compiler.release=17`)
- **Node.js 20+** y **npm**
- Cuenta/credenciales de **Supabase** (o la base de datos configurada)
- Git

---

## ▶️ Cómo ejecutar

### 1) Backend

```bash
cd backend
# Con JDK 17:
./mvnw spring-boot:run -Dmaven.compiler.release=17
# Con JDK 25:
./mvnw spring-boot:run
```

La API queda en `http://localhost:8080`.
Swagger UI: `http://localhost:8080/swagger-ui/index.html`.
Credenciales de BD: se leen desde `backend/.env` (ver `backend/.env.example`).

### 2) Frontend

```bash
cd frontend
npm install
npm start      # ng serve → http://localhost:4200
```

El frontend apunta a `http://localhost:8080/api` (configurable en `frontend/src/environments/environment.ts`).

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
- **Técnicos**, **Categorías** y **Usuarios**: CRUD de catálogos (según rol).

Incluye componentes reutilizables (tabla, modal, badge de estado, tarjeta KPI, diálogo de
confirmación, notificaciones/toasts, spinner) y validación de formularios en el frontend.

---

## 🌿 Ramas

- `develop` — rama principal del backend.
- `prueba-frontend` — integración del frontend Angular (T2) sobre el monorepo.

---

## 🎓 Proyecto académico

Desarrollado con fines académicos para el curso de Soluciones Web.
