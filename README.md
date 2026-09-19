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

2. Configura la base de datos en `src/main/resources/application.properties`.

Ejemplo:

```properties
spring.application.name=gestion_de_incidencia_y_mantenimiento

spring.datasource.url=jdbc:postgresql://localhost:5432/fixora
spring.datasource.username=postgres
spring.datasource.password=tu_password
spring.datasource.driver-class-name=org.postgresql.Driver

spring.jpa.database-platform=org.hibernate.dialect.PostgreSQLDialect
spring.jpa.hibernate.ddl-auto=update
spring.jpa.show-sql=true

spring.security.oauth2.resourceserver.jwt.issuer-uri=https://tu-proveedor.supabase.co/auth/v1
```

> Si usas Supabase, reemplaza los valores por los de tu proyecto y asegúrate de mantener las credenciales fuera del control de versiones.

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

