# EduGestión — Sistema de Gestión Escolar

Sistema web para administrar alumnos, profesores, materias, calificaciones y asistencias.
Hecho con **HTML, CSS y JavaScript**. No hay que instalar nada y funciona sin internet.

## Cómo abrirlo

- **Doble clic en `index.html`** (Chrome o Edge).
- **Desde Visual Studio Code:** Archivo → Abrir carpeta → `EduGestion2`. Después Terminal → Nueva terminal,
  escribí `start index.html` y apretá Enter.

Para ver un cambio en el código: guardá con Ctrl+S y recargá la página con F5 en el navegador.

## Usuarios de prueba

| Usuario | Contraseña | Rol |
|---|---|---|
| admin | admin123 | Administración: ve y edita todo |
| diego.herrera | profe123 | Profesor de 1° A |
| laura.benitez | profe123 | Profesora de 1° A y 2° A |
| martina.lopez | alumno123 | Alumna de 1° A |

El resto usa `nombre.apellido` (sin tildes) con `profe123` o `alumno123`.

## Qué puede hacer cada rol

| Rol | Puede |
|---|---|
| Administración | Todo: alumnos, profesores, materias, notas, asistencias, usuarios y contraseñas |
| Profesor | Ver los alumnos y las notas de sus cursos, crear alumnos, cargar notas de sus materias y tomar asistencia |
| Alumno | Ver sus notas, su promedio y su asistencia |

Todos pueden cambiar la paleta de colores, el modo claro/oscuro y su contraseña en Configuración.

## Archivos

```
EduGestion2/
├── index.html                    La página que se abre
├── static/
│   ├── css/estilos.css           Diseño y colores
│   ├── fonts/                    Tipografía Manrope
│   └── js/
│       ├── datos.js              Datos de ejemplo, contraseñas con hash y guardado
│       ├── nombres.js            Nombres y apellidos que existen (no se edita a mano)
│       ├── validaciones.js       Qué se acepta en cada campo y palabras bloqueadas
│       └── edugestion.js         Pantallas, login, roles, permisos y acciones
├── EduGestion para enviar.html   Todo en un solo archivo, para mandar por mail
└── docs/                         Documento, presentación y manuales
```

`EduGestion para enviar.html` es una copia: si cambiás el código, esa copia no se actualiza sola.

## Datos

- Se guardan en el navegador de cada computadora. Para pasarlos a otra, entrá como `admin` →
  Configuración → **Descargar copia**, y allá usá **Restaurar copia**.
- Si un nombre real no se acepta, agregalo en `AGREGADOS`, dentro de `static/js/validaciones.js`.
- Es para clase y demostraciones: como no hay servidor, alguien con conocimientos técnicos
  puede ver o cambiar los datos guardados. No cargues datos reales.

Proyecto Integrador II · 2026 · Benja
