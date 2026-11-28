# Workflows n8n

Automatización del equipo para el criterio C4. Todos los datos de ejemplo son **sintéticos** (dataset oficial CC0 de la hackathon). No hay credenciales, tokens ni datos reales en esta carpeta.

## `ovp-borrador-informe.json`

> **Qué es este archivo.** El workflow que corre en producción es el publicado por el equipo en n8n Cloud (espacio `kickoff2026`). Este JSON es su **exportación documentada e importable** para el jurado (criterio C4): usa la misma integración con Supabase (trigger `avisar_n8n` y funciones `perfil_para_informe` y `guardar_informe`), tiene la lógica probada en [`lib/`](lib/) y credenciales como marcadores (`REEMPLAZAR`). Si el workflow en vivo cambia, hay que mantener este archivo alineado.

Prepara el **borrador** del informe OVP de un estudiante cuando guarda una evaluación RIASEC. Implementa la funcionalidad **F4** de [`docs/spec.md`](../docs/spec.md) y respeta las ADR [0002](../docs/adr/0002-puntaje-determinista.md) (la IA no calcula puntajes) y [0003](../docs/adr/0003-ia-borrador-con-evidencia.md) (borrador con evidencia, sin diagnóstico).

```mermaid
flowchart LR
  A[Supabase<br/>INSERT en evaluaciones] -->|trigger avisar_n8n<br/>pg_net + x-ovp-secret| B[Webhook n8n]
  B --> C{¿Entrada válida?}
  C -- no --> R400[400]
  C -- sí --> D[RPC perfil_para_informe]
  D --> E{¿Perfil?}
  E -- no --> R404[404]
  E -- sí --> F[Prompt con evidencias_validas]
  F --> G[IA: borrador JSON]
  G --> H{¿JSON válido?}
  H -- sí --> K[estado = borrador]
  H -- no --> I[IA: reintento con errores]
  I --> J{¿JSON válido?}
  J -- sí --> K
  J -- no --> L[estado = redaccion_manual]
  K --> M[RPC guardar_informe]
  L --> M
  M --> N{¿Actualizó?}
  N -- sí --> R200[200]
  N -- no, ya aprobado --> R409[409]
  M -.-> O[DECE revisa, edita y aprueba]
```

### Disparador

`POST /webhook/ovp-borrador-informe`, protegido con **Header Auth** (encabezado `x-ovp-secret`). Una petición sin el secreto se rechaza antes de leer datos (escenario «petición sin secreto»). El cuerpo es el que envía el trigger `avisar_n8n` de [`20261128090000_n8n_integracion.sql`](../supabase/migrations/20261128090000_n8n_integracion.sql) (ejemplo en [`ejemplos/payload-webhook.json`](ejemplos/payload-webhook.json)):

```json
{ "evaluacion_id": "<uuid>", "estudiante_codigo": "EST-049" }
```

La función `regenerar_informe` (solo DECE) vuelve a llamar al mismo webhook con el mismo cuerpo.

### Qué hace, paso a paso

1. **Normalizar entrada:** valida que `evaluacion_id` sea un uuid y que `estudiante_codigo` tenga el formato `EST-###`. Si falla, responde 400.
2. **Leer perfil:** `POST {supabase_url}/rest/v1/rpc/perfil_para_informe` con `{ "p_evaluacion_id": ... }`. La base devuelve el perfil **sin nombres**: `estudiante` (código, curso, necesidad educativa), `evaluacion_actual`, `historial_riasec`, `promedios` (año lectivo de la evaluación, dos decimales), `asistencia_pct`, `observaciones` y `evidencias_validas`. El workflow no recalcula nada. Si devuelve `null`, responde 404.
3. **Prompt:** pide a la IA un JSON con la forma exacta de [`src/types/informe.ts`](../src/types/informe.ts) y la lista `evidencias_validas`: `RIASEC-ACTUAL`, `ASISTENCIA`, `RIASEC-<año>`, `NOTA-<materia>` y `OBS-<id>`.
4. **Borrador IA:** modelo configurable en el nodo **Configuración** (`gpt-4o-mini` con los créditos de n8n Cloud, ver [`AI_USAGE.md`](../AI_USAGE.md)); el nodo de chat es intercambiable.
5. **Validar:**
   - Campos obligatorios y tipos de `ContenidoInforme`: `resumen`, `fortalezas[{texto, evidencias}]`, `areas_para_explorar[{area, por_que, evidencias}]`, `foda` (cuatro listas), `preguntas_sesion`, `senales[{texto, prioridad alta|media, evidencias}]` (puede estar vacía) y `ajustes_sesion`.
   - Cada fortaleza, área y señal cita al menos una evidencia, y todas están en `evidencias_validas`.
   - Sin lenguaje clínico ni de carrera única (`diagnóstico`, `trastorno`, `enfermedad`, `debe estudiar`, `tu carrera es`, …).
   - La necesidad educativa registrada solo puede mencionarse en `ajustes_sesion` (ADR 0003).

   Si falla, **reintenta una vez** enviando los errores al modelo; si vuelve a fallar, el estado es `redaccion_manual`. Si el proveedor de IA no responde, el flujo sigue y termina en `redaccion_manual`.
6. **Guardar:** `POST {supabase_url}/rest/v1/rpc/guardar_informe` con `p_evaluacion_id`, `p_estado` (`borrador` o `redaccion_manual`), `p_contenido` (el JSON validado, o `null` en `redaccion_manual`), `p_modelo` y `p_error` (motivos de validación, o `null`). La función es idempotente por `evaluacion_id`, calcula `tiene_senales` y **nunca pisa un informe `aprobado`**: en ese caso no devuelve nada y el workflow responde 409.
7. Responde `{ ok, evaluacion_id, estado }`.

`aprobado_por` y la fecha de aprobación los completa el DECE desde la app (F5).

### Cómo importarlo y ejecutarlo

1. En n8n: *Workflows → Import from File* → `n8n/ovp-borrador-informe.json`.
2. Crear tres credenciales (no se guardan en Git):
   - **Supabase API**: URL del proyecto y clave `service_role` (solo vive en n8n; las dos funciones solo las puede ejecutar `service_role`).
   - **Header Auth**: nombre `x-ovp-secret`, valor = el mismo secreto que se pasó a `public.configurar_n8n(url, secreto)`.
   - **OpenAI** (u otro proveedor compatible): el nodo «Modelo de chat» es intercambiable por cualquier chat model de n8n.
3. En el nodo **Configuración**, poner la URL del proyecto Supabase en `supabase_url` (y el `modelo`, si se cambia).
4. Asignar las credenciales en los nodos marcados `REEMPLAZAR` y activar el workflow.
5. En Supabase, ejecutar `select public.configurar_n8n('<URL de producción del webhook>', '<secreto>')`. El trigger `avisar_n8n` ya está en las migraciones; no hace falta un Database Webhook.

Prueba manual con datos sintéticos (reemplazar el uuid por el de una evaluación real):

```bash
curl -X POST "$N8N_WEBHOOK_URL" \
  -H "Content-Type: application/json" \
  -H "x-ovp-secret: $N8N_WEBHOOK_SECRET" \
  -d @n8n/ejemplos/payload-webhook.json
```

Sin el encabezado, n8n responde 403. La prueba de punta a punta con la base y la IA reales es [`scripts/prueba-flujo.ts`](../scripts/prueba-flujo.ts).

## Lógica probada

La lógica de los nodos Code vive en [`lib/`](lib/) y tiene pruebas:

```bash
node --test n8n/tests/logica.test.js     # 18 pruebas, sin dependencias
node n8n/scripts/build-workflow.mjs      # regenera el JSON con la lógica de lib/
```

- `lib/perfil.js`: valida la entrada del webhook y prepara el perfil de `perfil_para_informe` para la IA.
- `lib/prompt.js`: instrucciones al modelo con los límites de la ADR 0003 y la forma de `informe.ts`.
- `lib/validar-informe.js`: validación del JSON de la IA contra `evidencias_validas`.

Las pruebas también ejecutan los nodos Code del JSON exportado (borrador y `redaccion_manual`) y comprueban que el código incrustado coincide con `lib/`. No editar a mano el código de los nodos Code dentro del JSON: cambiar `lib/` y regenerar. `n8n/package.json` fija `type: commonjs` porque el `package.json` de la raíz es `type: module`.

## Ejemplos

- `ejemplos/payload-webhook.json`: cuerpo que envía `avisar_n8n`.
- `ejemplos/perfil-para-informe-EST-049.json`: forma de la respuesta de `perfil_para_informe` (códigos, notas y asistencia del dataset oficial; puntajes, historial y observaciones ilustrativos).
- `ejemplos/respuesta-ia-valida.json`: borrador válido, con la forma de `ContenidoInforme`.
