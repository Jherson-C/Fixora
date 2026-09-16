# FIXORA

### Sistema Web para la Gestión y Seguimiento de Incidencias y Mantenimiento de Infraestructura

**FIXORA** es una plataforma web orientada a la gestión y seguimiento de incidencias relacionadas con infraestructura. Su objetivo es centralizar el registro de infraestructuras, reportes de incidencias y procesos de mantenimiento en una sola plataforma.

El proyecto busca facilitar el seguimiento de los problemas reportados, los mantenimientos realizados y los técnicos encargados de atenderlos.

---

## 🛠️ Tecnologías

### Backend

* Java
* Spring Boot
* Spring Data JPA
* Spring Security
* JWT
* Maven

### Frontend

* Angular
* TypeScript
* HTML
* CSS

### Base de datos

* PostgreSQL
* Supabase

### Herramientas

* Git
* GitHub
* Postman
* Visual Studio Code

---

## 🏗️ Arquitectura

El proyecto seguirá una arquitectura cliente-servidor:

```text
Angular
   │
   │ HTTP / REST
   ▼
Spring Boot
   │
   │ JPA / Hibernate
   ▼
PostgreSQL
(Supabase)
```

El backend estará organizado mediante una arquitectura en capas:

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

## 📌 Funcionalidades principales

FIXORA contempla inicialmente:

* 👤 Gestión de usuarios
* 🏢 Gestión de infraestructuras
* 🚨 Registro y seguimiento de incidencias
* 🔧 Gestión de mantenimientos
* 👨‍🔧 Gestión de técnicos
* 🔐 Autenticación mediante JWT
* ✅ Validación de datos
* 🔌 API REST

---

## 🚧 Estado del proyecto

**En desarrollo**

Actualmente se está desarrollando la primera versión del backend utilizando Spring Boot y PostgreSQL mediante Supabase.

### Próximamente

* [ ] Configuración de base de datos
* [ ] Creación de entidades
* [ ] Implementación de API REST
* [ ] CRUD de módulos principales
* [ ] Validaciones
* [ ] Manejo de excepciones
* [ ] Autenticación con Spring Security y JWT
* [ ] Pruebas con Postman
* [ ] Desarrollo del frontend con Angular
* [ ] Integración Frontend + Backend

---

## 🌿 Rama principal

La rama principal de desarrollo del proyecto es:

```text
develop
```

---

## 🎓 Proyecto académico

FIXORA es un proyecto desarrollado con fines académicos como parte del desarrollo de una aplicación web utilizando tecnologías modernas para backend, frontend y gestión de bases de datos.
