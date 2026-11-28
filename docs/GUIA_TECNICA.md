# Guía técnica para el equipo · Base de datos y automatización

Explicación de lo que construimos en Supabase (datos y permisos) y en n8n (automatización con IA), y cómo se conectan. Complementa [ARQUITECTURA.md](ARQUITECTURA.md) y [spec.md](spec.md).

## 1. Panorama

La **app web** (Vercel) es la interfaz. **Supabase** guarda los datos y decide quién ve qué. **n8n** arma el perfil de cada estudiante, pide a la IA una propuesta de informe, la valida y la guarda para que el DECE la revise.

```text
Estudiante responde → Supabase guarda y recalcula → avisa a n8n → IA redacta → n8n valida
→ Supabase guarda → DECE revisa y aprueba → el estudiante ve su "Mensaje de tu consejería"
```

## 2. Base de datos (Supabase)

PostgreSQL en la nube con inicio de sesión y permisos. Plan gratuito.

### 2.1 Tablas

| Tabla | Qué guarda | Origen |
|---|---|---|
| `estudiantes` | 240 estudiantes (`EST-###`), curso, paralelo, NEE | Dataset ficticio oficial (CC0) |
| `docentes` | 14 docentes (`DOC-##`) y su materia | Dataset oficial |
| `notas` | 10.080 notas por parcial, quimestre y materia | Dataset oficial |
| `asistencia` | 18.480 registros diarios | Dataset oficial |
| `evaluaciones` | Respuestas, puntajes y código RIASEC de cada actividad | 600 históricas generadas por `data/historial.ts` y las respondidas en la app |
| `observaciones` | Anotaciones de los docentes | Generadas por script y las registradas o importadas por docentes |
| `informes` | Informe de cada evaluación: estado y contenido | Lo crea la base; lo llenan n8n o el DECE |
| `perfiles` | Usuario, rol (estudiante, dece, docente) y su código | `data/cargar.ts` |

**Cómo leer algunos campos**
- `sintetica = true`: historial de años anteriores generado por script; `false`: respondido en la app.
- `codigo_riasec`: las 3 dimensiones más altas. "RIS" = Realista, Investigador, Social.
- `puntajes`: 0 a 100 por dimensión = (suma de 6 respuestas − 6) ÷ 18 × 100.
- Estados de `informes`: `pendiente` (n8n trabajando), `borrador` (propuesta de la IA, en pantalla "Por revisar"), `redaccion_manual` (la IA falló; el DECE escribe), `aprobado` (lo ve el estudiante).
- `tiene_senales`: la IA encontró algo para conversar; esos casos van primero.
- NEE (necesidades educativas especiales): viene del sistema académico (columna `necesidad_educativa`); en la vida real la registra el DECE con el informe de un profesional. La IA no la infiere.

### 2.2 Seguridad (RLS: Row Level Security)

Reglas que la base aplica siempre, aunque alguien intente saltarse la app:
- **Estudiante:** solo sus datos y su informe **aprobado**; no ve observaciones docentes.
- **DECE:** ve todo; edita y aprueba informes.
- **Docente:** lista de estudiantes y solo sus propias observaciones; no ve notas ni informes; no puede registrar a nombre de otro docente.
- **Sin sesión:** nada.

Claves: la **anónima** la usa la app (es pública por diseño; RLS protege). La **`service_role`** salta RLS: solo existe en n8n y en el `.env.local` local. Nunca en Vercel ni en Git.

### 2.3 Lo que la base hace sola (triggers)

1. `normalizar_evaluacion` (antes de guardar): recalcula el puntaje desde las 36 respuestas y fija año y curso. Un puntaje falso enviado desde el navegador se ignora.
2. Índice único: una evaluación por estudiante y año.
3. `crear_informe_pendiente` (después de guardar): crea el informe en `pendiente`.
4. `avisar_n8n` (después de guardar): con `pg_net` llama al webhook de n8n con `{evaluacion_id, estudiante_codigo}` y el secreto `x-ovp-secret`. URL y secreto viven en el esquema privado `privado.config`, que la API no expone.

### 2.4 Funciones (RPC)

| Función | Quién | Qué hace |
|---|---|---|
| `perfil_para_informe` | Solo n8n | Perfil agregado **sin nombres** y lista de evidencias válidas |
| `guardar_informe` | Solo n8n | Guarda el resultado; nunca pisa un informe aprobado |
| `resumen_dece` | Solo DECE | Cifras del panel por curso |
| `reiniciar_mi_actividad` | Solo el estudiante | Borra su evaluación del año (para repetir la demo) |
| `regenerar_informe` | Solo DECE | Vuelve a pedir la propuesta a n8n |
| `configurar_n8n` | Solo `service_role` | Registra URL y secreto del webhook |

Las migraciones de `supabase/migrations/` recrean la base en orden.

## 3. Automatización (n8n)

Workflow **"OVP · Borrador de informe"** en n8n Cloud (exportado en `n8n/ovp-borrador-informe.json`).

1. **Webhook** recibe el aviso de Supabase; sin el secreto correcto, lo rechaza.
2. **Valida la entrada** (formato del ID y `EST-###`).
3. **Lee el perfil** con `perfil_para_informe`.
4. **IA** (OpenAI `gpt-4o-mini`, créditos incluidos en n8n): responde solo en JSON, en español, sin lenguaje clínico, sin diagnosticar ni decidir carreras, citando evidencia (`OBS-135`, `NOTA-Matemática`, `ASISTENCIA`…).
5. **Validación en código:** todas las partes presentes, cada fortaleza, área y señal cita evidencias que **existen** en el perfil, sin palabras clínicas.
6. **Reintento** con los errores si no pasa.
7. **Si vuelve a fallar** o la IA no responde: `redaccion_manual` con el motivo.
8. **Si pasa:** `guardar_informe` lo deja en `borrador` ("Propuesta generada con IA").

Produce: resumen, fortalezas, áreas para explorar, FODA, preguntas para la sesión, señales para conversar y ajustes. Tarda de 15 a 25 segundos.

Credenciales (dentro de n8n, nunca en el JSON): Supabase API (`service_role`), Header Auth (`x-ovp-secret`), OpenAI (créditos de n8n).

## 4. Qué hace la IA y qué hace la persona

- La IA **redacta** la propuesta completa. El DECE la **edita** ("Guardar cambios"), la **aprueba** o pide otra ("Pedir nueva propuesta a la IA").
- El "Mensaje de tu consejería" del estudiante **no** es otra llamada a la IA: es el informe aprobado convertido por código a una versión breve.

## 5. Respuestas para el jurado

- **¿La IA calcula el resultado?** No; la base lo calcula con una regla fija y reproducible.
- **¿Qué datos ve la IA?** Códigos y datos agregados; nunca nombres.
- **¿Y si inventa?** Cada afirmación debe citar evidencia existente o se rechaza.
- **¿Y si falla?** Reintento y luego redacción manual; el sistema funciona sin IA.
- **¿Diagnostica?** No; el lenguaje clínico se bloquea.
- **¿Quién decide?** El DECE. El estudiante solo ve lo aprobado.
- **¿Por qué las mismas 36 actividades cada año?** Para que la trayectoria sea comparable; se aplica una vez al año. Siguiente paso: banco de variantes por curso redactadas con ayuda de IA y revisadas por el DECE.

## 6. Cálculos sin IA (fórmulas)

Todos se calculan con reglas fijas, en la base de datos o en la app, y tienen pruebas automáticas.

| Cálculo | Fórmula | Dónde |
|---|---|---|
| Puntaje de una dimensión RIASEC | (suma de sus 6 respuestas − 6) ÷ 18 × 100, redondeado al entero. Cada respuesta vale de 1 a 4, así que la suma va de 6 a 24 | `puntaje.ts` y trigger `normalizar_evaluacion` |
| Código RIASEC | Las 3 dimensiones con mayor puntaje, de mayor a menor. En empate se usa el orden fijo R, I, A, S, E, C | Igual |
| Porcentaje de asistencia | (días presente + días atraso) ÷ días registrados × 100, con un decimal | `metricas.ts`, `perfil_para_informe`, `resumen_dece` |
| Promedio por materia | Media de las notas parciales del año lectivo, con dos decimales (escala de 0 a 10) | `metricas.ts`, `perfil_para_informe` |
| Promedio general | Media de los promedios por materia | Perfil del DECE |
| Asistencia baja | Asistencia menor a 85 % | Panel y perfil del DECE |
| Materia en riesgo | Promedio menor a 7 (nota mínima de aprobación del dataset) | Perfil y notas |
| Participación por curso | Estudiantes con actividad del año ÷ estudiantes del curso | Panorama por curso |
| Intereses por curso | Actividades cuya dimensión principal es X ÷ actividades del curso × 100 | `resumen.ts` |
| Alertas automáticas del perfil | Un factor por cada regla que se cumple: asistencia menor a 85 %, alguna materia con promedio menor a 7, al menos una observación docente del año. Prioridad alta con 2 o más factores; media con 1. Se muestran siempre, también si el informe se redacta a mano | `alertas.ts` |
| Orden de la cola del DECE | 1) propuestas con señales, 2) propuestas sin señales, 3) redacción manual, 4) procesando, 5) aprobados; dentro de cada grupo, lo más reciente primero | `ordenCola.ts` |

## 7. Glosario

RIASEC (Holland): Realista, Investigador, Artístico, Social, Emprendedor, Convencional · DECE: Departamento de Consejería Estudiantil · NEE: necesidades educativas especiales · RLS: reglas de acceso por fila · Trigger: acción automática de la base · RPC: función de la base que la app llama · Webhook: dirección que arranca el workflow · `pg_net`: extensión que permite a la base hacer ese llamado.
