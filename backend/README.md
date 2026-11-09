# FIXORA — Backend

Sistema web para la gestión y seguimiento de incidencias y mantenimiento de infraestructura.

> **Este backend forma parte del monorepo `Fixora-Backend`.** El código está en la carpeta
> `backend/` y el frontend Angular en `frontend/`. Todos los comandos de Maven se ejecutan
> desde `backend/`.

FIXORA es una plataforma diseñada para centralizar el registro de infraestructuras, incidencias, mantenimientos y técnicos encargados de la atención de fallas. La idea principal es ofrecer una solución organizada y escalable para la administración operativa de activos y servicios de infraestructura.

---

## 🧩 Descripción del proyecto

FIXORA permite:

- Registrar usuarios, técnicos e infraestructura.
- Registrar incidencias con estado y trazabilidad de cambios (historial y comentarios).
- Gestionar mantenimientos preventivos y correctivos.
- Visualizar la trazabilidad de los servicios y activos.
- Exponer una API REST segura con autenticación basada en JWT.
- Integrarse con PostgreSQL/Supabase como capa de persistencia.

El proyecto está pensado como una solución completa para la gestión de mantenimiento y soporte técnico, con un backend en Java + Spring Boot y una base de datos relacional.

---

## 🚀 Tecnologías

### Backend

- Java 25
- Spring Boot 4
- Spring Web MVC
- Spring Data JPA
- Spring Security
- OAuth2 Resource Server
- JWT
- Maven

### Base de datos

- PostgreSQL
- Supabase

### Frontend

- Angular 22
- TypeScript
- Bootstrap 5
- HTML / CSS

### Herramientas

- Git
- GitHub
- Postman
- Visual Studio Code

---

## 🏗️ Arquitectura

La aplicación sigue un modelo cliente-servidor con backend REST y base de datos relacional.

```text
Angular / Cliente
      │
      │ HTTP / REST
      ▼
Spring Boot API
      │
      │ JPA / Hibernate
      ▼
PostgreSQL / Supabase
```

La estructura del backend está organizada por capas:

```text
Controller
    ↓
Service
    ↓
Repository
    ↓
Database
```

---

## ✨ Funcionalidades principales

- 👤 Gestión de usuarios
- 🏢 Gestión de infraestructuras
- 🚨 Registro y seguimiento de incidencias
- 🔧 Gestión de mantenimientos
- 👨‍🔧 Gestión de técnicos
- 🔐 Autenticación y autorización basada en JWT
- ✅ Validación de datos de entrada
- 🔌 API REST para consumo del frontend o terceros
- 🧱 Manejo centralizado de excepciones

---

## 📁 Estructura del proyecto

```text
Fixora-Backend/
├─ backend/                  ← este proyecto (API REST)
│  ├─ src/
│  │  ├─ main/
│  │  │  ├─ java/com/fixora/gestion_de_incidencia_y_mantenimiento/
│  │  │  │  ├─ config/
│  │  │  │  ├─ controller/
│  │  │  │  ├─ dto/
│  │  │  │  ├─ exception/
│  │  │  │  ├─ model/
│  │  │  │  ├─ repository/
│  │  │  │  └─ service/
│  │  │  └─ resources/
│  │  │     └─ application.properties
│  │  └─ test/
│  ├─ .mvn/
│  ├─ README.md
│  ├─ pom.xml
│  ├─ mvnw
│  ├─ mvnw.cmd
│  ├─ .env.example
│  ├─ .gitignore
│  └─ .gitattributes
└─ frontend/                 ← aplicación Angular (T2)
```

---

## ⚙️ Requisitos previos

Antes de ejecutar el proyecto, asegúrate de tener instalado:

- **JDK 25** (obligatorio: el `pom.xml` compila con `release 25`). El lanzador
  `run.ps1` / `run.sh` lo detecta automáticamente; si arrancas con Maven a mano,
  asegúrate de que `JAVA_HOME` apunte a ese JDK.
- Maven (o usa el wrapper `mvnw` incluido)
- PostgreSQL / Supabase
- Git
- IDE recomendado: IntelliJ IDEA o VS Code

---

## 🛠️ Configuración

1. Clona el repositorio:

```bash
git clone https://github.com/RodrigoAC24/FIXORA.git
cd FIXORA
```

2. Configura las credenciales en un archivo `.env` en la raíz del proyecto (Spring Boot lo carga automáticamente):

```bash
cp .env.example .env
```

Edita `.env` y completa tus valores:

```properties
DB_PASSWORD=tu_password_de_supabase
SUPABASE_AUTH_API_KEY=tu_publishable_key_de_supabase
```

> ⚠️ **Nunca subas el archivo `.env` a git**: está en `.gitignore` y contiene credenciales reales. Cada desarrollador crea su propio `.env` local.
>
> **Para la API key:** Supabase Dashboard → Project Settings → API → Project API keys → copia la clave *publishable* (anon).
>
> Si ejecutas el JAR desde otra carpeta sin `.env`, define las mismas variables como variables de entorno del sistema (`setx DB_PASSWORD "..."` en Windows).

Las conexiones (URL, usuario, JWT issuer) quedan en `src/main/resources/application.properties`, que sí se versiona — solo la contraseña y la API key viven fuera, en el `.env`.

3. Descarga dependencias y compila el proyecto (requiere JDK 25):

```bash
# macOS / Linux
./mvnw clean install

# Windows (PowerShell)
.\mvnw.cmd clean install
```

---

## ▶️ Ejecutar la aplicación

Requiere **JDK 25** instalado. El lanzador incluido lo detecta automáticamente:

```powershell
# Windows (PowerShell o CMD)
.\run.cmd
```

```bash
# macOS / Linux
./run.sh
```

> Alternativa: `.\run.ps1` (PowerShell) o, manualmente con `JAVA_HOME` apuntando al
> JDK 25, `.\mvnw.cmd spring-boot:run` (Windows) / `./mvnw spring-boot:run` (macOS/Linux).

La API quedará disponible en:

```text
http://localhost:8080
```

> 🧹 **Si aparece `class file has wrong version ...`**
> significa que la carpeta `target/` tiene clases compiladas con otro JDK. Limpia y
> vuelve a compilar:
>
> ```powershell
> .\mvnw.cmd clean
> .\mvnw.cmd spring-boot:run
> ```
>
> ```bash
> ./mvnw clean
> ./mvnw spring-boot:run
> ```

> 🧨 **Si aparece `No se puede sobrescribir la variable HOME`**
> era un bug del lanzador: usaba `$home`, que en PowerShell es una variable
> automática de **solo lectura**. Ya está corregido en `run.ps1` (variable
> `$jdkPath`). Si tu copia es vieja, actualiza el repo con `git pull` o cambia
> `$home` por `$jdkPath` en las líneas 49–50. También puedes arrancar a mano:
>
> ```powershell
> $env:JAVA_HOME = "C:\Program Files\Java\jdk-25.0.1"
> .\mvnw.cmd spring-boot:run
> ```
>
> Si después de corregirlo ves `No se encontro un JDK 25 en esta maquina`, es que
> falta instalarlo (no es un error del código):
> [Temurin 25](https://adoptium.net/temurin/releases/?version=25) o
> `winget install EclipseAdoptium.Temurin.25.JDK`.

> 📄 **Si falla la conexión a la base de datos**, revisa que exista `backend/.env`:
>
> ```powershell
> Copy-Item .env.example .env
> ```
>
> y que tenga `DB_PASSWORD` y `SUPABASE_AUTH_API_KEY`. El `.env` real no viaja en
> Git; pídelo al responsable del equipo.

---

## 🔐 Autenticación, roles y permisos

Las rutas `/api/...` están protegidas con JWT (Supabase). El backend no usa
sesiones: cada petición debe llevar el token en el header
`Authorization: Bearer TU_ACCESS_TOKEN`.

### 1. Registrarse

`POST /api/auth/register` con body:

```json
{
  "nombre": "Nombre del usuario",
  "email": "correo@ejemplo.com",
  "password": "contraseña"
}
```

Responde `201` con el `access_token` listo para usar. La cuenta se crea en
Supabase **y** en la tabla local `usuarios` con rol `USER`.

### 2. Iniciar sesión

`POST /api/auth/login` con body:

```json
{
  "email": "correo@ejemplo.com",
  "password": "contraseña"
}
```

La respuesta incluye `access_token` y `refresh_token`. Guarda ambos: el
primero se usa en cada petición y el segundo permite renovar la sesión.

### 3. Renovar la sesión

Cuando el `access_token` expira (Supabase lo emite con una duración corta), el
frontend llama a:

`POST /api/auth/refresh` con body:

```json
{
  "refresh_token": "TU_REFRESH_TOKEN"
}
```

El backend lo reenvía a Supabase y devuelve un nuevo par
`access_token` + `refresh_token`. El `authInterceptor` de Angular hace esto
automáticamente ante un `401` y repite la petición original una sola vez.

### 4. Usar un endpoint protegido

Agrega el header del token a cada petición, por ejemplo:

```text
GET http://localhost:8080/api/incidencias
Authorization: Bearer TU_ACCESS_TOKEN
```

### 5. Alternativa: Swagger UI

Abre `http://localhost:8080/swagger-ui/index.html`, pulsa **Authorize**,
escribe `Bearer TU_ACCESS_TOKEN` y podrás probar todos los endpoints desde el
navegador sin usar Postman.

### Roles

El rol vive en la tabla local `usuarios.rol` (no en el token de Supabase) y se
resuelve en cada petición:

| Rol | Cómo se obtiene | Permisos principales |
|---|---|---|
| `USER` | Registro normal (`/api/auth/register`) | Crear incidencias y comentarios; editar **solo lo suyo** (sin cambiar el estado). Lectura de todos los módulos. |
| `TECNICO` | El ADMIN lo promueve con `PUT /api/usuarios/{id}` | Todo lo del USER + gestionar incidencias (incluye cambiar estado), registrar historial de estados, materiales usados y actualizar mantenimientos. |
| `ADMIN` | Promoción desde `PUT /api/usuarios/{id}` | Todo: listar usuarios, CRUD de catálogos (técnicos, infraestructuras, categorías), crear mantenimientos, editar historial y cualquier DELETE. |

> Para promover a alguien: `PUT /api/usuarios/{id}` enviando el rol completo en
> el body (`USER`, `TECNICO` o `ADMIN`). Un rol distinto de esos tres responde
> `400` y no se guarda.

### Crear el primer administrador

El registro público siempre crea usuarios con rol `USER`. Para tener la primera
cuenta `ADMIN`:

1. En **Supabase Dashboard → Authentication → Users → Add user**, crea el
   correo del administrador y marca **Auto Confirm User**.
2. En **Supabase Dashboard → SQL Editor**, ejecuta
   [`scripts/seed-admin.sql`](scripts/seed-admin.sql) cambiando el correo por el
   del administrador.
3. Inicia sesión en FIXORA con esa cuenta.

El script inserta o actualiza la fila en `usuarios` con `rol = 'ADMIN'`. Es
necesario porque el backend resuelve el rol desde esa tabla local, no desde el
token de Supabase. Si solo creas el usuario en Supabase Auth, `/api/auth/me`
responderá que el usuario no existe en la tabla local.

### Consultar las tablas directamente

En **Supabase → SQL Editor**:

```sql
select * from usuarios;
select * from tecnicos;
select * from incidencias;
select * from mantenimientos;
select * from infraestructuras;
select * from categorias_infraestructura;
select * from comentarios_incidencia;
select * from historial_estados;
select * from materiales_usados;
```

### Errores frecuentes

- `401 Unauthorized`: falta el header `Authorization`, el token expiró o no
  es válido.
- `403 Forbidden`: el rol autenticado no tiene permiso (p. ej. un USER
  listando usuarios) o intentó modificar recursos ajenos.
- `400 Bad Request`: datos inválidos (campos mal validados o rol no permitido).
- `404 Not Found`: la URL o el ID no existe.

---

## 🧪 Endpoints principales

Todos viven bajo `/api` y requieren JWT, excepto los de autenticación:

| Módulo | Rutas | Escritura |
|---|---|---|
| Auth | `/api/auth/register`, `/api/auth/login`, `/api/auth/refresh` | público |
| Usuarios | `/api/usuarios` | lectura solo `ADMIN`; `PUT`/`DELETE` solo `ADMIN` |
| Técnicos | `/api/tecnicos` | `POST`/`PUT` solo `ADMIN` |
| Infraestructuras | `/api/infraestructuras` | `POST`/`PUT` solo `ADMIN` |
| Categorías | `/api/categorias-infraestructura` | `POST`/`PUT` solo `ADMIN` |
| Incidencias | `/api/incidencias` | `POST` cualquiera; `PUT` dueño/`TECNICO`/`ADMIN`; `DELETE` `ADMIN` |
| Comentarios | `/api/comentarios-incidencia` | `POST` cualquiera; `PUT` dueño/`ADMIN`; `DELETE` `ADMIN` |
| Historial | `/api/historial-estados` | `POST` `ADMIN`/`TECNICO`; `PUT`/`DELETE` `ADMIN` |
| Mantenimientos | `/api/mantenimientos` | `POST` `ADMIN`; `PUT` `ADMIN`/`TECNICO`; `DELETE` `ADMIN` |
| Materiales | `/api/materiales-usados` | `POST`/`PUT` `ADMIN`/`TECNICO`; `DELETE` `ADMIN` |

Cada módulo ofrece las operaciones CRUD básicas: listado, consulta por ID,
creación, actualización y eliminación.

Documentación interactiva (Swagger UI): `http://localhost:8080/swagger-ui/index.html`
— JSON abierto: `http://localhost:8080/v3/api-docs`

---

## 🚧 Estado del proyecto

Backend en funcionamiento con seguridad, roles y documentación Swagger.

### Completado

- [x] Configuración de la base de datos (Supabase + `.env`)
- [x] Creación de entidades
- [x] Implementación de API REST
- [x] CRUD de módulos principales
- [x] Validaciones y manejo de excepciones
- [x] Seguridad con Spring Security + JWT (roles `USER`, `TECNICO`, `ADMIN`)
- [x] Registro e inicio de sesión (`/api/auth/register`, `/api/auth/login`)
- [x] Renovación de sesión con refresh token (`/api/auth/refresh`)
- [x] Guía para crear el primer administrador (`scripts/seed-admin.sql`)
- [x] Autorización por rol y propiedad de los recursos
- [x] Pruebas automatizadas (JUnit + MockMvc)
- [x] Documentación Swagger (springdoc + botón Authorize)
- [x] Frontend Angular 22 integrado con la API (T2)

---

## 🌿 Rama principal

La rama principal del desarrollo es:

```text
develop
```

---

## 🎓 Proyecto académico

FIXORA es un proyecto desarrollado con fines académicos y de aprendizaje, enfocado en la construcción de una aplicación web moderna con tecnologías backend y base de datos actuales.

---

## 👤 Autor

- Rodrigo AC
