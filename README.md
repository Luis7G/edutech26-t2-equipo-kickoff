# Brújula · Orientación vocacional · Equipo Kickoff

**Track T2 · Infraestructura y mejora de sistemas educativos estudiantiles**

**Demo en vivo:** https://edutech26-t2-equipo-kickoff.vercel.app (usuarios de prueba en la pantalla de inicio)

**Brújula** es un portafolio vocacional digital del estudiante: reúne en un solo perfil, desde 8.º de EGB hasta Bachillerato, los resultados de las actividades de Orientación Vocacional y Profesional (OVP), las notas y la asistencia del sistema académico y las observaciones docentes. Con ese perfil, un workflow de n8n prepara el borrador del informe individual que el Departamento de Consejería Estudiantil (DECE) revisa, corrige y aprueba.

## Problema

El Manual de OVP del Ministerio de Educación (2.ª ed., 2021) define la OVP como un proceso continuo que debe trabajarse desde edades tempranas y no solo en Bachillerato. También pide que el DECE mantenga una sesión individual con cada estudiante al cierre de cada quimestre y que se lleve un registro del proceso.

En la práctica, la OVP se trabaja con talleres en papel (hojas A4, fichas, post-its) y el registro de cada estudiante queda disperso. Para una profesional del DECE con cientos de estudiantes, calificar instrumentos y redactar cada informe a mano no es viable. El resultado es que la OVP se concentra en los últimos años, cuando el estudiante ya está por decidir, y se pierde la trayectoria de los años anteriores.

## Usuario

- **Usuario principal:** la profesional del DECE que acompaña la OVP de toda la institución. Necesita saber a quién atender primero, con qué evidencia y con un informe listo para revisar.
- **Usuario secundario:** el estudiante de 8.º EGB a 3.º BGU, que responde las actividades desde su teléfono o computador y ve sus áreas para explorar.
- **Contribuyente:** el docente o tutor, que registra observaciones breves sobre el estudiante.

## Evidencia

Detalle en [docs/evidencia.md](docs/evidencia.md).

1. **Relato de campo (DECE-01):** una psicóloga de DECE del entorno de un integrante del equipo relata que la carga de trabajo le impide aplicar OVP en todos los niveles y que la concentra en los cursos finales, aunque la normativa indica iniciar antes. Es un relato transmitido por el integrante; la confirmación directa con preguntas estructuradas está pendiente.
2. **Planificaciones reales:** revisamos cuatro planificaciones trimestrales de OVP de 8.º y 9.º EGB de una unidad educativa particular (2026-2027). Muestran talleres de 40 minutos con material en papel y ningún registro digital del avance individual. No se suben al repositorio porque contienen nombres reales.
3. **Normativa:** Manual de OVP, 2.ª edición (Ministerio de Educación, 2021), capítulos 3 y 5.

## Qué resolvemos y qué no

**Resolvemos (demo):**
- Actividad OVP digital (cuestionario de intereses con ítems originales basados en el modelo RIASEC de Holland) con puntaje automático y transparente.
- Perfil longitudinal que integra resultados OVP, notas, asistencia y observaciones docentes.
- Borrador de informe preparado por n8n con IA, con cada afirmación ligada a su evidencia.
- Cola de casos y revisión del DECE: editar, aprobar o rechazar el borrador.
- Portal docente para registrar observaciones del aula, con permisos limitados por RLS.

**No resolvemos:**
- Diagnóstico de trastornos, enfermedades o necesidades educativas. La IA solo señala patrones para conversar, con su evidencia.
- Decisiones automáticas de carrera. Los resultados son áreas para explorar, no destinos.
- Integración real con Runachay u otros sistemas del Ministerio (en la demo se usa el dataset ficticio).
- Bolsa de empleo, envío de datos a universidades o uso comercial de perfiles.
- Tests psicométricos propietarios sin licencia.

## Arquitectura

Resumen en [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md), especificación en [docs/spec.md](docs/spec.md) y decisiones en [docs/adr/](docs/adr/).

![Arquitectura](docs/arquitectura.png)

```text
Estudiante / DECE ──► App web (React + Vite) ──► Supabase (Auth, PostgreSQL con RLS)
                                                   │ webhook al guardar una evaluación
                                                   ▼
                                     n8n: arma el perfil ──► IA (borrador JSON) ──► validación
                                                   │
                                                   ▼
                                    informe en estado "borrador" ──► revisión y aprobación DECE
```

## Principios

- El puntaje del cuestionario se calcula sin IA, con reglas visibles.
- La IA redacta borradores; el DECE revisa y decide.
- Cada señal o recomendación cita la evidencia que la sustenta.
- A la IA solo se envían códigos (`EST-###`), nunca nombres.
- Si la IA falla, el perfil y los puntajes siguen disponibles y el informe se marca para redacción manual.

## Planificación

Plan de trabajo y prioridades en [docs/PLAN.md](docs/PLAN.md). Guion del Show and Tell en [docs/PITCH.md](docs/PITCH.md).

## Ejecución

### Usar la demo desplegada

Abre https://edutech26-t2-equipo-kickoff.vercel.app y elige un usuario de prueba:

| Usuario | Correo | Clave | Qué ver |
|---|---|---|---|
| Estudiante de 10.º | `est082@demo.ovp` | `demo-est-2026` | Cuestionario, resultado explicado y trayectoria desde 8.º |
| Estudiante de 8.º | `est014@demo.ovp` | `demo-est-2026` | Primer año de OVP |
| Profesional del DECE | `dece@demo.ovp` | `demo-dece-2026` | Panel con indicadores, cola de casos, perfil con evidencia y revisión del informe |
| Docente de Matemática | `docente@demo.ovp` | `demo-doc-2026` | Registro de observaciones del aula que alimentan el perfil |

Todos los datos son sintéticos (ver [Privacidad](#privacidad)); la interfaz los presenta como lo haría la institución en producción.

### Ejecutar en local

Requisitos: [bun](https://bun.sh) 1.3 o superior, un proyecto de Supabase y una instancia de n8n.

```bash
bun install
cp .env.example .env.local     # completar URL y claves de Supabase
bun run dev                    # http://localhost:5173
```

Preparar la base de datos (una sola vez):

1. Aplicar en orden las migraciones de `supabase/migrations/` (SQL Editor de Supabase o `supabase db push`).
2. Cargar el dataset ficticio, el historial sintético y los usuarios de prueba: `bun run data:cargar`.
3. Importar `n8n/ovp-borrador-informe.json` en n8n, configurar sus credenciales (ver [n8n/README.md](n8n/README.md)) y publicarlo.
4. Registrar en Supabase la URL del webhook y el secreto con la función `configurar_n8n` (solo `service_role`).
5. Opcional: `bun run data:precargar` crea borradores reales para cinco estudiantes.

### Pruebas

```bash
bun run test          # reglas de negocio (Vitest)
bun run typecheck
bun run lint
bun run test:e2e      # flujo completo con Playwright contra Supabase y n8n reales
bun --env-file=.env.local scripts/prueba-flujo.ts   # integridad de la base y workflow n8n
```

## Privacidad

Solo se usan datos sintéticos: el dataset ficticio de la organización (CC0) y un historial OVP generado por script. En una implementación real con menores de edad se requiere:

- Consentimiento informado de representantes y asentimiento del estudiante.
- Acceso por roles con Row Level Security: cada estudiante ve solo su perfil; el DECE ve los de su institución; el docente solo registra observaciones.
- Seudonimización antes de enviar datos a servicios de IA y acuerdo de tratamiento con el proveedor.
- Registro de quién aprueba cada informe y política de retención alineada con la LOPDP.
