# Workflows n8n

Automatización del equipo para el criterio C4. Todos los datos de ejemplo son **sintéticos** (dataset oficial CC0 de la hackathon). No hay credenciales, tokens ni datos reales en esta carpeta.

## `ovp-borrador-informe.json`

Prepara el **borrador** del informe OVP de un estudiante cuando guarda una evaluación RIASEC. Implementa la funcionalidad **F4** de [`docs/spec.md`](../docs/spec.md) y respeta las ADR [0002](../docs/adr/0002-puntaje-determinista.md) (la IA no calcula puntajes) y [0003](../docs/adr/0003-ia-borrador-con-evidencia.md) (borrador con evidencia, sin diagnóstico).

```mermaid
flowchart LR
  A[Supabase<br/>INSERT en evaluaciones] -->|Database Webhook<br/>+ x-ovp-secret| B[Webhook n8n]
  B --> C{¿Entrada válida?}
  C -- no --> R400[400]
  C -- sí --> D{¿Informe ya aprobado?}
  D -- sí --> R409[409, no se toca]
  D -- no --> E[Leer evaluación, estudiante,<br/>notas, asistencia, observaciones]
  E --> F[Construir perfil anonimizado<br/>+ evidencias E1..En]
  F --> G[IA: borrador JSON]
  G --> H{¿JSON válido?}
  H -- sí --> K[estado = borrador]
  H -- no --> I[IA: reintento con errores]
  I --> J{¿JSON válido?}
  J -- sí --> K
  J -- no --> L[estado = redaccion_manual]
  K --> M[Upsert en informes<br/>por evaluacion_id]
  L --> M
  M --> R200[200]
  M -.-> N[DECE revisa, edita y aprueba]
```

### Disparador

`POST /webhook/ovp-borrador-informe`, protegido con **Header Auth** (encabezado `x-ovp-secret`). Una petición sin el secreto se rechaza antes de leer datos (escenario «petición sin secreto»).

Acepta dos formas de entrada (ejemplos en [`ejemplos/`](ejemplos/)):

- Database Webhook de Supabase: `{ "type": "INSERT", "table": "evaluaciones", "record": { "id": "...", "estudiante_codigo": "EST-014", ... } }`
- Llamada directa: `{ "evaluacion_id": "...", "estudiante_codigo": "EST-014" }`

### Qué hace, paso a paso

1. **Normalizar entrada:** valida `evaluacion_id` y el formato `EST-###`. Si falla, responde 400.
2. **¿Ya aprobado?:** si el informe de esa evaluación ya está `aprobado`, responde 409 y no lo sobrescribe.
3. **Leer datos** de Supabase por REST: `evaluaciones`, `estudiantes` (sin `nombre_ficticio` ni `representante_codigo`), `notas`, `asistencia` y `observaciones`.
4. **Construir perfil:** calcula promedio por materia y porcentaje de asistencia con las reglas de F3, y numera cada dato como evidencia (`E1`, `E2`, …). A la IA solo van códigos y datos agregados.
5. **Borrador IA:** pide un JSON con `fortalezas`, `areas_para_explorar`, `foda`, `preguntas_sesion` y `senales_para_conversar` (cada señal cita ids de evidencia).
6. **Validar:** campos obligatorios, que cada señal cite evidencias que existen y que no haya lenguaje de diagnóstico ni «carrera única». Si falla, **reintenta una vez** enviando los errores al modelo; si vuelve a fallar, el estado es `redaccion_manual`. Si el proveedor de IA no responde, el flujo sigue y termina en `redaccion_manual`.
7. **Guardar:** upsert en `informes` con `on_conflict=evaluacion_id`, así una ejecución repetida actualiza el mismo informe (escenario «ejecución repetida»). El contenido incluye el borrador, las evidencias y el perfil para que el panel del DECE enlace cada señal con su evidencia.
8. Responde `{ ok, evaluacion_id, estado }`.

### Salida guardada en `informes`

| Campo | Valor |
|---|---|
| `evaluacion_id` | id de la evaluación |
| `estado` | `borrador` o `redaccion_manual` |
| `contenido` | JSON: campos del borrador + `evidencias` + `perfil` + `meta` (fecha, intentos, errores de validación) |

`aprobado_por` y la fecha de aprobación los completa el DECE desde la app (F5).

### Supuestos sobre el esquema

Columnas tomadas del dataset oficial y de [`docs/ARQUITECTURA.md`](../docs/ARQUITECTURA.md). Si la migración usa otros nombres, ajustar solo las URL de los nodos «Leer …»:

- `estudiantes.codigo`, `notas.codigo_estudiante`, `asistencia.codigo_estudiante` (como en los CSV).
- `observaciones.estudiante_codigo`, `observaciones.docente_codigo`, `observaciones.fecha`, `observaciones.texto`.
- `evaluaciones.id`, `evaluaciones.estudiante_codigo`, `evaluaciones.anio_lectivo`, `evaluaciones.puntajes` (`{R,I,A,S,E,C}`), `evaluaciones.codigo` (código de tres letras).
- `informes.evaluacion_id` con restricción **única** (necesaria para el upsert).

### Cómo importarlo y ejecutarlo

1. En n8n: *Workflows → Import from File* → `n8n/ovp-borrador-informe.json`.
2. Crear tres credenciales (no se guardan en Git):
   - **Supabase API**: URL del proyecto y clave `service_role` (solo vive en n8n).
   - **Header Auth**: nombre `x-ovp-secret`, valor = secreto compartido.
   - **OpenAI** (u otro proveedor compatible): el nodo «Modelo de chat» es intercambiable por cualquier chat model de n8n. Registrar el modelo usado en [`AI_USAGE.md`](../AI_USAGE.md).
3. En el nodo **Configuración**, poner la URL del proyecto Supabase en `supabase_url`.
4. Asignar las credenciales en los nodos (marcados `REEMPLAZAR`) y activar el workflow.
5. En Supabase: *Database → Webhooks →* INSERT en `evaluaciones` → URL de producción del webhook, con el encabezado `x-ovp-secret`.

Prueba manual con datos sintéticos:

```bash
curl -X POST "$N8N_WEBHOOK_URL" \
  -H "Content-Type: application/json" \
  -H "x-ovp-secret: $N8N_WEBHOOK_SECRET" \
  -d @n8n/ejemplos/payload-webhook-directo.json
```

Sin el encabezado, n8n responde 403.

## Lógica probada

La lógica de los nodos Code vive en [`lib/`](lib/) y tiene pruebas:

```bash
node --test n8n/tests/logica.test.js     # 11 pruebas, sin dependencias
node n8n/scripts/build-workflow.mjs      # regenera el JSON con la lógica de lib/
```

- `lib/perfil.js`: perfil anonimizado, promedios, asistencia y evidencias.
- `lib/prompt.js`: instrucciones al modelo con los límites de la ADR 0003.
- `lib/validar-informe.js`: validación del JSON de la IA.

No editar a mano el código de los nodos Code dentro del JSON: cambiar `lib/` y regenerar.

## Ejemplos

- `ejemplos/payload-webhook-supabase.json` y `ejemplos/payload-webhook-directo.json`: entradas del webhook.
- `ejemplos/entrada-perfil-EST-014.json`: filas sintéticas de EST-014 (dataset oficial) más una evaluación y dos observaciones de ejemplo.
- `ejemplos/respuesta-ia-valida.json`: forma esperada del borrador.
