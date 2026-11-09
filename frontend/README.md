# 🛠️ FIXORA Frontend (Angular)

Interfaz web de **FIXORA**, desarrollada con **Angular 22** (componentes *standalone*) y
**Bootstrap 5**, que consume la API REST del backend Spring Boot.

> Parte del monorepo `Fixora-Backend`. El backend está en `../backend`.

---

## 🚀 Tecnologías

- **Angular 22** (standalone components, signals, control flow `@if` / `@for`)
- **TypeScript** + **RxJS**
- **Reactive Forms** con validaciones
- **HttpClient** + interceptores funcionales (JWT y manejo de errores)
- **Bootstrap 5** (estilos y componentes)
- **Routing** con *lazy loading* y guards

---

## 📂 Estructura

```text
frontend/src/
├─ environments/
│  ├─ environment.ts              # desarrollo: apiBaseUrl = http://localhost:8080/api
│  └─ environment.prod.ts         # producción: apiBaseUrl = /api (mismo origen)
└─ app/
   ├─ core/
   │  ├─ models/                  # Interfaces de las 9 entidades
   │  ├─ services/                # AuthService + un service CRUD por entidad
   │  ├─ interceptors/            # auth.interceptor, error.interceptor
   │  ├─ guards/                  # authGuard, guestGuard, adminGuard
   │  └─ util/                    # Manejo de errores y catálogos de estados
   ├─ shared/components/          # Componentes reutilizables
   │  ├─ modal/                   # Modal genérico (accesible, cierra con Esc)
   │  ├─ confirm-dialog/          # Confirmación de eliminación
   │  ├─ tabla/                   # Listado reutilizable: buscador, contador y tabla
   │  ├─ estado-badge/            # Badge de estado con colores
   │  ├─ kpi-card/                # Tarjeta de indicador
   │  ├─ page-header/             # Encabezado de página
   │  ├─ sidebar/ · topbar/       # Navegación y barra superior
   │  ├─ spinner/                 # Indicador de carga
   │  └─ toast-container/         # Notificaciones
   ├─ layout/main-layout.component.ts
   ├─ features/
   │  ├─ auth/login/              # Login + registro
   │  ├─ dashboard/               # Centro de Mando Operativo
   │  ├─ incidencias/             # CRUD de incidencias
   │  ├─ infraestructura/         # CRUD de activos
   │  ├─ mantenimientos/          # CRUD de mantenimientos
   │  ├─ tecnicos/                # CRUD de técnicos
   │  ├─ categorias/              # CRUD de categorías
   │  └─ usuarios/                # CRUD de usuarios (ADMIN)
   ├─ app.config.ts               # HttpClient + interceptores + router
   ├─ app.routes.ts               # Rutas con guards y lazy loading
   └─ app.ts / app.html
```

---

## ⚙️ Requisitos

- **Node.js 22.22.3+ o 24.15+** (requisito de Angular 22). **Node 20 no funciona.**
- **npm** 10+ (viene incluido con Node).

Verifica con:

```bash
node -v
npm -v
```

## ⚙️ Instalación y ejecución

```bash
npm install
npm start          # ng serve → http://localhost:4200
```

> En Windows (PowerShell) los mismos comandos `npm install` y `npm start` funcionan igual.
>
> Requiere que el backend esté corriendo en `http://localhost:8080` (CORS ya configurado).

Build de producción:

```bash
npm run build      # genera dist/fixora-frontend
```

---

## 🔌 Integración con el backend

- **Autenticación:** `POST /api/auth/login`; se guardan `access_token` y `refresh_token`.
  El `authInterceptor` adjunta el access token como `Authorization: Bearer <token>` y,
  ante un `401`, llama a `POST /api/auth/refresh`, guarda los tokens nuevos y repite la
  petición original una sola vez.
- **Perfil y rol:** `GET /api/auth/me` (roles `USER`, `TECNICO`, `ADMIN`).
- **CRUD:** cada entidad tiene su servicio (`IncidenciaService`, `InfraestructuraService`, …)
  con `listar / obtener / crear / actualizar / eliminar`.
- **Manejo de errores:** el `errorInterceptor` traduce las respuestas de error del backend a
  notificaciones legibles y, ante un `401`, cierra la sesión y redirige al login. Es el único
  responsable de mostrar errores HTTP, para evitar avisos duplicados.
- **Alta de usuarios:** el módulo de Usuarios crea la cuenta con `POST /api/auth/register`
  y después aplica el rol con `PUT /api/usuarios/{id}`.

---

## ✅ Cobertura de la rúbrica (T2)

| Requisito | Implementación |
|---|---|
| Estructura en componentes/servicios/modelos | `core/`, `shared/`, `features/` |
| Navegación con Routing | `app.routes.ts` + sidebar, con lazy loading y guards |
| Framework visual | Bootstrap 5 |
| Formularios de registro/edición | Reactive Forms en todos los módulos |
| Consumo REST con HttpClient | `provideHttpClient` + servicios por entidad |
| Integración con ≥3 entidades | 7 entidades integradas |
| Operaciones CRUD | Incidencias, Infraestructura, Mantenimientos, Técnicos, Categorías, Usuarios |
| Validación en el frontend | Validators espejo de las reglas del backend + validador cruzado de fechas |
| Mensajes de error / feedback | Interceptor de errores (único responsable del aviso) + toasts + spinners + estados vacíos |
| Componentes reutilizables | `app-tabla`, modal, confirm-dialog, badge, KPI, spinner, toast, header |
| Tipo estricto | `strict` y `strictTemplates` activos en `tsconfig.json` |
| Entornos | `environment.ts` (dev) y `environment.prod.ts` con `fileReplacements` |
| Pruebas | `npm run test:ci` (Vitest): utilidades, servicio REST y rutas/guards |
