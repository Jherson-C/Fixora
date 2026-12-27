# 🛠️ FIXORA Frontend (Angular)

Interfaz web de **FIXORA**, desarrollada con **Angular 22** (componentes *standalone*) y
**Tailwind CSS 4**, que consume la API REST del backend Spring Boot.

> Parte del monorepo `Fixora-Backend`. El backend está en `../backend`.

---

## 🚀 Tecnologías

- **Angular 22** (standalone components, signals, control flow `@if` / `@for`)
- **TypeScript** + **RxJS**
- **Reactive Forms** con validaciones
- **HttpClient** + interceptores funcionales (JWT, errores y caché)
- **Tailwind CSS 4** con tokens propios (vidrio, modo claro/oscuro) en `src/styles.css`
- **Routing** con *lazy loading*, guards y View Transitions
- **Vitest** para pruebas unitarias

---

## 📂 Estructura

```text
frontend/src/
├─ styles.css                     # Tokens de diseño, componentes base y animaciones
├─ environments/
│  ├─ environment.ts              # desarrollo: apiBaseUrl = http://localhost:8080/api
│  └─ environment.prod.ts         # producción: apiBaseUrl = URL pública de la API
└─ app/
   ├─ core/
   │  ├─ models/                  # Interfaces de las entidades
   │  ├─ services/                # AuthService, TemaService, contadores y un service CRUD por entidad
   │  ├─ interceptors/            # auth (JWT + refresh), error (avisos), cache (GET en memoria)
   │  ├─ guards/                  # authGuard, guestGuard, rolGuard / adminGuard
   │  └─ util/                    # Errores, fechas, correo y catálogos de estados
   ├─ shared/
   │  ├─ components/
   │  │  ├─ graficos/             # Área, barras, dona, medidor, ranking, sparkline (SVG propio)
   │  │  ├─ tabla/ · paginador/   # Listados con buscador y paginación
   │  │  ├─ modal/ · drawer/      # Ventanas accesibles (cierran con Esc)
   │  │  ├─ confirm-dialog/       # Confirmación de eliminación
   │  │  ├─ estado-badge/ · kpi-card/ · empty-state/
   │  │  ├─ page-header/          # Encabezado de cada vista
   │  │  ├─ texto-animado/        # Texto que se escribe letra a letra
   │  │  ├─ sidebar/ · topbar/    # Navegación (píldora deslizante) y barra superior
   │  │  ├─ icon/ · logo/ · spinner/ · toast-container/
   │  └─ directives/
   │     ├─ contar.directive.ts   # Cifras con dígitos que ruedan
   │     └─ al-ver.directive.ts   # Anima los gráficos al entrar en pantalla
   ├─ layout/main-layout.component.ts
   ├─ features/
   │  ├─ auth/login/              # Login + registro
   │  ├─ dashboard/               # Centro de Mando
   │  ├─ incidencias/             # CRUD, comentarios e historial
   │  ├─ infraestructura/         # CRUD de activos
   │  ├─ mantenimientos/          # Órdenes y materiales usados
   │  ├─ tecnicos/ · usuarios/    # Catálogos de personas (ADMIN)
   │  ├─ configuracion/           # Perfil, apariencia, categorías, estados y permisos
   │  └─ acceso-denegado/
   ├─ app.config.ts               # HttpClient + interceptores + router (View Transitions)
   ├─ app.routes.ts               # Rutas con guards y lazy loading
   └─ app.ts / app.html
```

---

## 🎞️ Animaciones

| Animación | Dónde vive |
|---|---|
| Cambio de página con desenfoque | `withViewTransitions` en `app.config.ts` + `::view-transition-*` en `styles.css` |
| Píldora del menú que sigue al cursor y se estira al cambiar de vista | `sidebar.component.ts` |
| Títulos escritos letra a letra con cursor | `texto-animado.component.ts` |
| Cifras con dígitos que ruedan | `contar.directive.ts` (`[appContar]`) |
| Gráficos que se dibujan al verse | `al-ver.directive.ts` + clases `.crecer-*`, `.revelar-x`, `.barrido` |
| Entrada escalonada de bloques y filas | `.contenido-ruta`, `.escalonar`, `.lista-viva` en `styles.css` |

Todas respetan `prefers-reduced-motion`: con "reducir movimiento" activado en el sistema,
el contenido aparece directamente.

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
| Framework visual | Tailwind CSS 4 con sistema de diseño propio (vidrio, modo claro/oscuro) |
| Formularios de registro/edición | Reactive Forms en todos los módulos |
| Consumo REST con HttpClient | `provideHttpClient` + servicios por entidad |
| Integración con ≥3 entidades | 7 entidades integradas |
| Operaciones CRUD | Incidencias, Infraestructura, Mantenimientos, Técnicos, Usuarios y Categorías (en Configuración) |
| Validación en el frontend | Validators espejo de las reglas del backend + validador cruzado de fechas |
| Mensajes de error / feedback | Interceptor de errores (único responsable del aviso) + toasts + spinners + estados vacíos |
| Componentes reutilizables | `app-tabla`, paginador, modal, drawer, confirm-dialog, badge, KPI, gráficos, texto animado, spinner, toast, header |
| Tipo estricto | `strict` y `strictTemplates` activos en `tsconfig.json` |
| Entornos | `environment.ts` (dev) y `environment.prod.ts` con `fileReplacements` |
| Pruebas | `npm run test:ci` (Vitest): utilidades, servicios REST, paginador, directiva de cifras y rutas/guards |
