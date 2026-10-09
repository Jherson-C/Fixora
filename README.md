# FIXORA

Sistema web para la gestión y seguimiento de incidencias y mantenimiento de infraestructura.

FIXORA es una plataforma diseñada para centralizar el registro de infraestructuras, incidencias, mantenimientos y técnicos encargados de la atención de fallas. La idea principal es ofrecer una solución organizada y escalable para la administración operativa de activos y servicios de infraestructura.

---

## 🧩 Descripción del proyecto

FIXORA permite:

- Registrar usuarios, técnicos e infraestructura.
- Registrar incidencias con estado, prioridad y observaciones.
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

### Frontend (planeado)

- Angular
- TypeScript
- HTML
- CSS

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
FIXORA/
├─ src/
│  ├─ main/
│  │  ├─ java/com/fixora/gestion_de_incidencia_y_mantenimiento/
│  │  │  ├─ config/
│  │  │  ├─ controller/
│  │  │  ├─ exception/
│  │  │  ├─ model/
│  │  │  ├─ repository/
│  │  │  └─ service/
│  │  └─ resources/
│  │     └─ application.properties
│  └─ test/
├─ .mvn/
├─ README.md
├─ pom.xml
├─ mvnw
├─ mvnw.cmd
├─ package.json
├─ .gitignore
└─ .gitattributes
```

---

## ⚙️ Requisitos previos

Antes de ejecutar el proyecto, asegúrate de tener instalado:

- Java 25+
- Maven
- PostgreSQL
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

3. Descarga dependencias y compila el proyecto:

```bash
./mvnw clean install
```

---

## ▶️ Ejecutar la aplicación

```bash
./mvnw spring-boot:run
```

La API quedará disponible en:

```text
http://localhost:8080
```

---

## 🔐 Probar la autenticación y las tablas

Las rutas `/api/...` están protegidas con JWT de Supabase. Para probarlas desde
Postman, sigue siempre este orden:

### 1. Crear o verificar un usuario de prueba

En Supabase, ve a **Authentication → Users** y crea un usuario con correo y
contraseña, o utiliza uno que ya exista.

### 2. Obtener un `access_token`

En Postman crea una petición `POST` a la siguiente URL. Reemplaza únicamente
`TU_PROJECT_REF` por el identificador de tu proyecto Supabase:

```text
https://TU_PROJECT_REF.supabase.co/auth/v1/token?grant_type=password
```

Agrega estos headers:

```text
apikey: TU_SUPABASE_ANON_KEY
Content-Type: application/json
```

La clave se obtiene en **Supabase → Project Settings → API → Project API
keys**. No la escribas directamente en este README ni en el código.

En **Body → raw → JSON**, envía las credenciales del usuario de prueba:

```json
{
  "email": "correo-del-usuario-de-prueba",
  "password": "contraseña-del-usuario-de-prueba"
}
```

La respuesta contiene un campo llamado `access_token`. Copia su valor; no
utilices la `anon key` como token de autenticación.

### 3. Probar un endpoint protegido

Inicia el backend y envía una petición, por ejemplo:

```text
GET http://localhost:8080/api/usuarios
```

Agrega el siguiente header, reemplazando `TU_ACCESS_TOKEN` por el valor
obtenido en el paso anterior:

```text
Authorization: Bearer TU_ACCESS_TOKEN
```

Este header debe enviarse en cada petición a `/api/usuarios`,
`/api/infraestructuras`, `/api/incidencias`, `/api/mantenimientos` o
`/api/tecnicos`.

Para probar un registro completo, utiliza el mismo token y ejecuta las
operaciones `GET`, `POST`, `PUT` y `DELETE` desde Postman. Los cuerpos JSON
deben respetar los campos y validaciones definidos por cada entidad.

### 4. Consultar las tablas directamente

Si solo necesitas confirmar que Hibernate creó las tablas o revisar sus datos,
abre **Supabase → Table Editor**. También puedes utilizar **SQL Editor** con
consultas como:

```sql
select * from usuario;
select * from infraestructura;
select * from incidencia;
select * from mantenimiento;
select * from tecnico;
```

Los nombres pueden variar según la configuración de Hibernate; si una consulta
no encuentra la tabla, utiliza el nombre mostrado en **Table Editor**.

### Errores frecuentes

- `401 Unauthorized`: falta el header `Authorization`, el token expiró o no
  es válido.
- `403 Forbidden`: el usuario autenticado no tiene permiso para la operación.
- `404 Not Found`: la URL o el endpoint no existe.
- Error de hostname: la URL debe usar `TU_PROJECT_REF`, no el nombre de la
  aplicación Spring.

---

## 🧪 Endpoints principales

El backend expone rutas REST bajo el prefijo `/api`.

Ejemplos:

- `/api/usuarios`
- `/api/infraestructuras`
- `/api/incidencias`
- `/api/mantenimientos`
- `/api/tecnicos`

Cada módulo cuenta con operaciones CRUD básicas: listado, consulta por ID, creación, actualización y eliminación.

---

## 🚧 Estado del proyecto

Actualmente el proyecto se encuentra en desarrollo activo, con el backend en implementación y estructura base ya definida.

### Próximamente

- [ ] Configuración de la base de datos
- [ ] Creación de entidades
- [ ] Implementación de API REST
- [ ] CRUD de módulos principales
- [ ] Validaciones y manejo de excepciones
- [ ] Seguridad con Spring Security + JWT
- [ ] Pruebas con Postman
- [ ] Desarrollo del frontend con Angular
- [ ] Integración frontend + backend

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
