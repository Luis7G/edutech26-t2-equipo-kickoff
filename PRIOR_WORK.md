# Trabajo previo

Todo el código del proyecto se escribe dentro de la ventana oficial (viernes 27, 17:00, a sábado 28 de noviembre de 2026, 14:00, UTC-5). Esta lista declara los recursos que no escribió el equipo.

## Fuentes conceptuales

| Recurso | Procedencia | Licencia | Uso en el proyecto |
|---|---|---|---|
| Manual de OVP, 2.ª edición (2021) | Ministerio de Educación del Ecuador y VVOB | Distribución gratuita; reproducción con autorización y cita | Marco del proceso: ejes, roles del DECE y periodicidad. No se copia su contenido. |
| Modelo RIASEC de intereses vocacionales | John L. Holland, teoría publicada | Teoría académica | Base de las seis dimensiones del cuestionario. Los ítems del cuestionario son originales del equipo. |
| Planificaciones trimestrales de OVP (8.º y 9.º EGB) | Unidad educativa particular, facilitadas a un integrante | Uso interno, no publicadas | Evidencia del proceso actual. No se suben al repositorio. |
| Informe de investigación "Digitalización de la OVP" | Elaborado por un integrante antes del evento | Del equipo | Insumo de la investigación inicial. |

## Datos

| Recurso | Procedencia | Licencia | Uso en el proyecto |
|---|---|---|---|
| Dataset ficticio de un colegio (240 estudiantes) | Organización de la Hackathon EduTech 2026 | CC0 | Estudiantes, notas, asistencia y docentes de la demo. |

## Librerías y plantillas

No se usaron plantillas de n8n ni boilerplates de terceros, salvo la plantilla oficial de Vite.

| Recurso reutilizado | Procedencia | Licencia | Uso en el proyecto |
|---|---|---|---|
| Plantilla `react-ts` de Vite | `bun create vite` | MIT | Estructura inicial del frontend |
| React, React DOM | Registro público de paquetes JS | MIT | Interfaz |
| React Router | Registro público de paquetes JS | MIT | Rutas del estudiante y del DECE |
| Tailwind CSS | Registro público de paquetes JS | MIT | Estilos |
| Zod | Registro público de paquetes JS | MIT | Validación del contenido del informe |
| supabase-js | Registro público de paquetes JS | MIT | Cliente de Supabase |
| Vitest, Playwright, oxlint, TypeScript | Registro público de paquetes JS | MIT / Apache-2.0 | Pruebas, lint y tipos |
| Supabase (Auth, PostgreSQL, pg_net) | Servicio en la nube, plan gratuito | Servicio | Backend y base de datos |
| n8n Cloud y créditos de OpenAI incluidos | Servicio en la nube | Servicio | Workflow del borrador de informe |
| Vercel | Servicio en la nube, plan gratuito | Servicio | Despliegue del frontend |
| Motion (`motion/react`) | Registro público de paquetes JS | MIT | Animaciones de la interfaz |
| Plus Jakarta Sans (`@fontsource-variable`) | Tokotype vía Fontsource | SIL Open Font License 1.1 | Tipografía |
| Fotografías de aula en Colombia (`public/img/aula.jpg`, `public/img/escaleras.jpg`) | Peace Corps, vía rawpixel / Openverse | CC0 (dominio público) | Imágenes del inicio de sesión y del portal del estudiante |
| Skill `motion-design` de LottieFiles | GitHub `LottieFiles/motion-design-skill` | MIT | Guía de principios de animación para los agentes de IA; no se incluye en el código |
| `read-excel-file` | [Repositorio de Catamphetamine](https://github.com/catamphetamine/read-excel-file) | MIT | Lectura de archivos Excel (.xlsx) para importar observaciones docentes |
