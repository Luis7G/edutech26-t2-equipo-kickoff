# Datos de demostración

**Todos los datos de este proyecto son sintéticos.** No se usan datos reales de estudiantes, familias ni docentes.

## Fuentes

| Fuente | Contenido | Licencia |
|---|---|---|
| Dataset ficticio de un colegio, Hackathon EduTech 2026 | 240 estudiantes (`EST-###`) de 8.º EGB a 3.º BGU, notas, asistencia, horarios y docentes (`DOC-##`), año lectivo 2025-2026 | CC0, generado por la organización |
| Historial OVP sintético | Respuestas y puntajes RIASEC de años anteriores y observaciones docentes, generados por script con semilla fija | Del equipo |

Del dataset de la organización se usan `estudiantes.csv`, `notas.csv`, `asistencia.csv` y `docentes.csv`. No se usan `pensiones.csv` ni `horarios.csv` porque no son parte del proceso OVP.

## Reglas

- Las claves son los códigos `EST-###` y `DOC-##`.
- A la IA solo se envían códigos, nunca `nombre_ficticio`.
- El campo `necesidad_educativa` del dataset es ficticio. Se usa como contexto para ajustar la sesión, nunca para que la IA infiera condiciones.
- Los archivos generados en esta carpeta indican el script y la semilla que los produjo.

## Contenido

- `dataset-ficticio/`: copia del dataset oficial (CC0) con su README original.
- `historial.ts`: genera, con la semilla `20261128`, las evaluaciones RIASEC de años anteriores y de una a cuatro observaciones docentes por estudiante. Los estudiantes con asistencia menor al 85 % reciben dos observaciones de atención, para que existan patrones que el DECE deba conversar.
- `cargar.ts`: carga todo en Supabase y crea los usuarios de prueba (`bun run data:cargar`).
- `precargar-demo.ts`: guarda evaluaciones del año actual para cinco estudiantes; cada una dispara el workflow real de n8n (`bun run data:precargar`).
