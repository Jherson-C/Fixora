# 🛠️ Fixora Frontend

Repositorio oficial del frontend para **Fixora**, una aplicación web desarrollada con **Angular** y estilizada con **Bootstrap** para la gestión y administración de incidencias y mantenimiento.

---

## 🚀 Tecnologías Utilizadas

* **Framework:** [Angular](https://angular.dev/) (Última versión)
* **Estilos y Componentes:** [Bootstrap 5](https://getbootstrap.com/) (Incluyendo Bootstrap Bundle con Popper)
* **Control de Versiones:** Git y GitHub

---

## 📂 Estructura del Proyecto

La arquitectura del proyecto sigue los estándares recomendados por Angular, organizada por componentes y módulos lógicos:

```text
Fixora-Frontend/
├── .angular/                # Archivos de caché y configuración interna de Angular
├── .vscode/                 # Configuraciones recomendadas para Visual Studio Code
├── node_modules/            # Dependencias del proyecto (generadas por npm)
├── public/                  # Archivos estáticos públicos (imágenes, iconos, etc.)
├── src/
│   ├── app/                 # Componentes, vistas y rutas principales de la app
│   │   ├── app.component.ts # Componente raíz
│   │   ├── app.routes.ts    # Enrutamiento principal de la aplicación
│   │   └── ...
│   ├── assets/              # Recursos locales (hojas de estilo, imágenes multimedia)
│   ├── index.html           # Página HTML principal
│   ├── main.ts              # Punto de entrada de la aplicación Angular
│   └── styles.css           # Estilos globales personalizados
├── angular.json             # Configuración central de Angular (Estilos globales y Scripts)
├── package.json             # Dependencias y scripts de ejecución del proyecto
└── tsconfig.json            # Configuración de TypeScript


⚙️ Guía de Instalación y Ejecución para el Equipo
Si acabas de clonar este repositorio, no necesitas instalar Bootstrap ni configurar manualmente el angular.json, ya que todo viene preconfigurado. Sigue estos simples pasos para ponerlo a marchar en tu entorno local:

1. Clonar el repositorio
Abre tu terminal y clona el proyecto:

Bash
git clone [https://github.com/RodrigoAC24/Fixora-Frontend.git](https://github.com/RodrigoAC24/Fixora-Frontend.git)
cd Fixora-Frontend
2. Instalar las dependencias
Instala automáticamente todas las librerías necesarias (incluyendo Angular CLI y Bootstrap) ejecutando:

Bash
npm install
3. Levantar el servidor de desarrollo
Inicia la aplicación en tu entorno local:

Bash
npm start
O alternativamente:

Bash
ng serve
4. Abrir en el navegador
Abre tu navegador web favorito y entra a la siguiente dirección:

http://localhost:4200/

🌿 Flujo de Trabajo con Git (Para el equipo)
Para mantener el orden y evitar conflictos al programar en equipo, sigue estas recomendaciones antes de subir código:

Asegúrate de estar en la rama principal o crea tu propia rama de trabajo:

Bash
git checkout main
git pull origin main
Realiza tus cambios, verifica que compile correctamente con npm start, y añade los archivos modificados:

Bash
git add .
Realiza el commit con un mensaje descriptivo de lo que hiciste:

Bash
git commit -m "feat: descripción de tu avance o componente"
Sube los cambios al repositorio remoto:

Bash
git push
