# Fixora

Sistema web para reportar fallas de infraestructura y darles seguimiento hasta que se resuelven. Un usuario reporta la
incidencia, un administrador asigna al técnico y cada cambio de estado queda registrado.

**[Probar la demo](https://fixora-demo.onrender.com)** · [Detalle técnico](docs/detalle.md)

La demo no pide cuenta ni instalar nada: entras con un clic como Admin, Técnico o Usuario.

![Dashboard del administrador: activos, incidencias, mantenimientos y casos sin técnico asignado](docs/img/dashboard.jpg)

| Gestión de incidencias | En el celular |
|---|---|
| <img src="docs/img/incidencias.jpg" width="600" alt="Listado de incidencias con filtros por estado, categoría y asignación"> | <img src="docs/img/movil.jpg" width="190" alt="Dashboard de un usuario en el celular"> |

## 1. Qué hace

- **Incidencias:** reporte, comentarios, filtros y un historial de cada cambio de estado.
- **Mantenimientos:** órdenes de trabajo con técnico, fechas y costo de materiales.
- **Infraestructura:** inventario de activos por categoría, ubicación y estado.
- **Dashboard:** indicadores y pendientes distintos según el rol.

| Rol | Qué puede hacer |
|---|---|
| Usuario | Reportar incidencias, comentar y editar solo las suyas |
| Técnico | Además, cambiar estados, actualizar mantenimientos y registrar materiales |
| Admin | Además, asignar técnicos, gestionar usuarios y catálogos, y eliminar registros |

Los permisos se validan en el backend, no solo en la pantalla.

## 2. Cómo probarla

1. Abre la [demo](https://fixora-demo.onrender.com) y entra como **Usuario**.
2. Toca **Reportar incidencia**, elige un activo y describe la falla.
3. Cierra sesión, entra como **Admin** y asígnale un técnico desde **Incidencias**.
4. Entra como **Técnico** para ver lo que cambia según el rol.

Los datos son de ejemplo. Tus cambios se guardan solo en tu navegador y **Reiniciar demo** los borra.

En local, con Node 22.22.3 o superior:

```bash
cd frontend
npm install
npm run start:demo
```

Abre http://localhost:4200. Para la versión con backend y base de datos, ver
[docs/detalle.md](docs/detalle.md#versión-completa-en-local).

## 3. Cómo está hecho

```mermaid
flowchart LR
  A[Angular 22] -->|REST + JWT| B[Spring Boot 4]
  B -->|JPA| C[(PostgreSQL)]
  B --> D[Supabase Auth]
  A -.->|modo demo| E[(localStorage)]
```

| Parte | Tecnologías |
|---|---|
| [Frontend](frontend/README.md) | Angular 22, TypeScript, RxJS, Tailwind CSS 4 |
| [Backend](backend/README.md) | Java 25, Spring Boot 4, Spring Security, Spring Data JPA, Swagger |
| Datos y acceso | PostgreSQL y Supabase Auth |
| Pruebas | Vitest en el frontend; JUnit y MockMvc en el backend |

- **La demo usa la misma interfaz que la versión completa.** Un [interceptor](frontend/src/app/demo/demo.interceptor.ts)
  responde en lugar de la API, con las mismas reglas y permisos.
- **La sesión se renueva sola.** Si el token vence, el frontend pide otro y repite la petición una vez.
- **Una incidencia admite un solo mantenimiento activo a la vez.** El backend rechaza el segundo.

## 4. Equipo

Proyecto académico del curso Soluciones Web, UPN, 2026-2.

| Nombre | Aportes principales |
|---|---|
| Jherson Cahuana | Seguridad y roles, integración de Angular con la API, despliegue y demo |
| Rodrigo Amoroto | Base del proyecto, primeras entidades y API CRUD |
| Clever Rojas | Categorías, comentarios, historial y materiales; diseño visual de la interfaz |
| Daniel Perez | Paginación, validaciones y recuperación de contraseña |

Este repositorio es la copia de Jherson. El original es [RodrigoAC24/Fixora](https://github.com/RodrigoAC24/Fixora).
