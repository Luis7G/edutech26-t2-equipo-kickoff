// Genera n8n/ovp-borrador-informe.json incrustando la lógica probada de n8n/lib/
// en los nodos Code. Así el workflow y las pruebas usan el mismo código.
// Uso: node n8n/scripts/build-workflow.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const dir = join(dirname(fileURLToPath(import.meta.url)), '..');
const lib = (f) => readFileSync(join(dir, 'lib', f), 'utf8').replace(/^module\.exports.*$/m, '').trim();

const SUPA = "={{ $('Configuración').first().json.supabase_url }}";
const supaUrl = (path) => `=${SUPA.slice(1).replace(/ }}$/, '')} }}/rest/v1/${path}`;

let x = 0;
const pos = () => [x += 240, 300];

const http = (name, url, position, extra = {}) => ({
  parameters: {
    url,
    authentication: 'predefinedCredentialType',
    nodeCredentialType: 'supabaseApi',
    options: {},
    ...extra.parameters,
  },
  name,
  type: 'n8n-nodes-base.httpRequest',
  typeVersion: 4.2,
  position,
  executeOnce: true,
  alwaysOutputData: true,
  credentials: { supabaseApi: { id: 'REEMPLAZAR', name: 'Supabase OVP (service role)' } },
  ...(extra.node || {}),
});

const code = (name, jsCode, position, extra = {}) => ({
  parameters: { jsCode },
  name, type: 'n8n-nodes-base.code', typeVersion: 2, position, ...extra,
});

const respond = (name, code, body, position) => ({
  parameters: {
    respondWith: 'json',
    responseBody: body,
    options: { responseCode: code },
  },
  name, type: 'n8n-nodes-base.respondToWebhook', typeVersion: 1.1, position,
});

const ifNode = (name, left, op, right, position) => ({
  parameters: {
    conditions: {
      options: { caseSensitive: true, leftValue: '', typeValidation: 'loose' },
      conditions: [{ id: name, leftValue: left, rightValue: right, operator: op }],
      combinator: 'and',
    },
    options: {},
  },
  name, type: 'n8n-nodes-base.if', typeVersion: 2, position,
});

const filas = (n) => `$('${n}').all().map(i => i.json).filter(r => r && Object.keys(r).length > 0)`;

const nodes = [
  {
    parameters: {
      httpMethod: 'POST', path: 'ovp-borrador-informe', authentication: 'headerAuth',
      responseMode: 'responseNode', options: {},
    },
    name: 'Webhook evaluación guardada', type: 'n8n-nodes-base.webhook', typeVersion: 2,
    position: pos(), webhookId: 'ovp-borrador-informe',
    credentials: { httpHeaderAuth: { id: 'REEMPLAZAR', name: 'Secreto webhook OVP (x-ovp-secret)' } },
  },
  {
    parameters: {
      assignments: { assignments: [
        { id: 'url', name: 'supabase_url', value: 'https://TU-PROYECTO.supabase.co', type: 'string' },
        { id: 'anio', name: 'anio_lectivo_por_defecto', value: '2025-2026', type: 'string' },
      ] },
      options: {},
    },
    name: 'Configuración', type: 'n8n-nodes-base.set', typeVersion: 3.4, position: pos(),
  },
  code('Normalizar entrada', `// Acepta el Database Webhook de Supabase ({ record: {...} }) o una llamada directa.
const body = $('Webhook evaluación guardada').first().json.body || {};
const record = body.record || body;
const evaluacion_id = record.id || body.evaluacion_id || null;
const estudiante_codigo = record.estudiante_codigo || body.estudiante_codigo || null;
const errores = [];
if (!evaluacion_id) errores.push('Falta evaluacion_id');
if (!/^EST-\\d{3}$/.test(estudiante_codigo || '')) errores.push('estudiante_codigo debe tener el formato EST-###');
return [{ json: { valido: errores.length === 0, errores, evaluacion_id, estudiante_codigo } }];`, pos()),
  ifNode('¿Entrada válida?', '={{ $json.valido }}', { type: 'boolean', operation: 'true', singleValue: true }, '', pos()),
  respond('Responder 400', 400, "={{ { ok: false, errores: $('Normalizar entrada').first().json.errores } }}", [x, 500]),
  http('Leer informe existente', supaUrl("informes?select=estado&evaluacion_id=eq.{{ $('Normalizar entrada').first().json.evaluacion_id }}"), pos()),
  ifNode('¿Ya aprobado?', '={{ $json.estado }}', { type: 'string', operation: 'equals' }, 'aprobado', pos()),
  respond('Responder 409 (aprobado)', 409, "={{ { ok: false, mensaje: 'El informe ya fue aprobado por el DECE; no se sobrescribe.' } }}", [x, 500]),
  http('Leer evaluación', supaUrl("evaluaciones?id=eq.{{ $('Normalizar entrada').first().json.evaluacion_id }}"), pos()),
  http('Leer estudiante', supaUrl("estudiantes?select=codigo,curso,paralelo,anio_nacimiento,necesidad_educativa&codigo=eq.{{ $('Normalizar entrada').first().json.estudiante_codigo }}"), pos()),
  http('Leer notas', supaUrl("notas?codigo_estudiante=eq.{{ $('Normalizar entrada').first().json.estudiante_codigo }}"), pos()),
  http('Leer asistencia', supaUrl("asistencia?select=estado&codigo_estudiante=eq.{{ $('Normalizar entrada').first().json.estudiante_codigo }}"), pos()),
  http('Leer observaciones', supaUrl("observaciones?estudiante_codigo=eq.{{ $('Normalizar entrada').first().json.estudiante_codigo }}&order=fecha.asc"), pos()),
  code('Construir perfil', `${lib('perfil.js')}

${lib('prompt.js')}

// --- Nodo: arma el perfil anonimizado y el prompt ---
const entrada = $('Normalizar entrada').first().json;
const evaluacion = ${filas('Leer evaluación')}[0];
const estudiante = ${filas('Leer estudiante')}[0];
if (!evaluacion) throw new Error('Evaluación no encontrada: ' + entrada.evaluacion_id);
if (!estudiante) throw new Error('Estudiante no encontrado: ' + entrada.estudiante_codigo);
if (!evaluacion.anio_lectivo) evaluacion.anio_lectivo = $('Configuración').first().json.anio_lectivo_por_defecto;
const { perfil, evidencias } = construirPerfil({
  estudiante,
  evaluacion,
  notas: ${filas('Leer notas')},
  asistencia: ${filas('Leer asistencia')},
  observaciones: ${filas('Leer observaciones')},
});
return [{ json: { evaluacion_id: entrada.evaluacion_id, estudiante_codigo: entrada.estudiante_codigo, perfil, evidencias, prompt: construirPrompt(perfil, evidencias) } }];`, pos()),
];

const chain = (name, textExpr, position) => ({
  parameters: { promptType: 'define', text: textExpr },
  name, type: '@n8n/n8n-nodes-langchain.chainLlm', typeVersion: 1.4, position,
  onError: 'continueRegularOutput',
});
const modelo = (name, position) => ({
  parameters: { model: 'gpt-4o-mini', options: { temperature: 0.3, responseFormat: 'json_object' } },
  name, type: '@n8n/n8n-nodes-langchain.lmChatOpenAi', typeVersion: 1, position,
  credentials: { openAiApi: { id: 'REEMPLAZAR', name: 'Proveedor IA (OpenAI compatible)' } },
});

const validar = (name, fuente, intento) => `${lib('validar-informe.js')}

${lib('prompt.js')}

// --- Nodo: valida el intento ${intento} ---
const ctx = $('${fuente}').first().json;
const respuesta = $input.first().json.text;
const r = validarInforme(respuesta, ctx.evidencias);
return [{ json: {
  evaluacion_id: ctx.evaluacion_id, estudiante_codigo: ctx.estudiante_codigo,
  perfil: ctx.perfil, evidencias: ctx.evidencias,
  valido: r.valido, errores: r.errores, informe: r.informe, intentos: ${intento},
  prompt_reintento: construirPrompt(ctx.perfil, ctx.evidencias, r.errores.length ? r.errores : ['No hubo respuesta del modelo']),
} }];`;

const xIA = x;
nodes.push(
  chain('Borrador IA', '={{ $json.prompt }}', pos()),
  modelo('Modelo de chat', [x, 520]),
  code('Validar intento 1', validar('Validar intento 1', 'Construir perfil', 1), pos()),
  ifNode('¿Válido?', '={{ $json.valido }}', { type: 'boolean', operation: 'true', singleValue: true }, '', pos()),
);
const xIf = x;
nodes.push(
  chain('Borrador IA (reintento)', '={{ $json.prompt_reintento }}', [xIf + 240, 520]),
  modelo('Modelo de chat (reintento)', [xIf + 240, 740]),
  code('Validar intento 2', validar('Validar intento 2', 'Validar intento 1', 2), [xIf + 480, 520]),
);
x = xIf + 480;
nodes.push(
  code('Preparar informe', `// borrador si la IA pasó la validación; redaccion_manual tras dos fallas (spec F4).
const r = $input.first().json;
const estado = r.valido ? 'borrador' : 'redaccion_manual';
const contenido = {
  ...(r.valido ? r.informe : {}),
  evidencias: r.evidencias,
  perfil: r.perfil,
  meta: { generado_en: new Date().toISOString(), intentos: r.intentos, errores_validacion: r.errores, origen: 'n8n/ovp-borrador-informe' },
};
return [{ json: { evaluacion_id: r.evaluacion_id, contenido, estado } }];`, pos()),
  http('Guardar informe (upsert)', supaUrl('informes?on_conflict=evaluacion_id'), pos(), {
    parameters: {
      method: 'POST',
      sendHeaders: true,
      headerParameters: { parameters: [{ name: 'Prefer', value: 'resolution=merge-duplicates,return=representation' }] },
      sendBody: true,
      specifyBody: 'json',
      jsonBody: '={{ JSON.stringify($json) }}',
    },
    node: { alwaysOutputData: false },
  }),
  respond('Responder 200', 200, "={{ { ok: true, evaluacion_id: $('Preparar informe').first().json.evaluacion_id, estado: $('Preparar informe').first().json.estado } }}", pos()),
  {
    parameters: {
      content: '## OVP Digital · borrador de informe\nSupabase llama a este webhook al insertar en `evaluaciones`.\n\n1. Rechaza peticiones sin el encabezado secreto.\n2. No sobrescribe informes ya aprobados por el DECE.\n3. Lee el perfil (datos sintéticos) y quita nombres.\n4. La IA redacta; el JSON se valida (campos, evidencias citadas, sin diagnóstico).\n5. Reintenta una vez; si falla, `redaccion_manual`.\n6. Guarda con upsert por `evaluacion_id`.\n\nEl DECE revisa y aprueba siempre.',
      height: 340, width: 420,
    },
    name: 'Nota', type: 'n8n-nodes-base.stickyNote', typeVersion: 1, position: [240, -120],
  },
);

const main = (to, idx = 0) => ({ node: to, type: 'main', index: idx });
const connections = {
  'Webhook evaluación guardada': { main: [[main('Configuración')]] },
  'Configuración': { main: [[main('Normalizar entrada')]] },
  'Normalizar entrada': { main: [[main('¿Entrada válida?')]] },
  '¿Entrada válida?': { main: [[main('Leer informe existente')], [main('Responder 400')]] },
  'Leer informe existente': { main: [[main('¿Ya aprobado?')]] },
  '¿Ya aprobado?': { main: [[main('Responder 409 (aprobado)')], [main('Leer evaluación')]] },
  'Leer evaluación': { main: [[main('Leer estudiante')]] },
  'Leer estudiante': { main: [[main('Leer notas')]] },
  'Leer notas': { main: [[main('Leer asistencia')]] },
  'Leer asistencia': { main: [[main('Leer observaciones')]] },
  'Leer observaciones': { main: [[main('Construir perfil')]] },
  'Construir perfil': { main: [[main('Borrador IA')]] },
  'Modelo de chat': { ai_languageModel: [[{ node: 'Borrador IA', type: 'ai_languageModel', index: 0 }]] },
  'Borrador IA': { main: [[main('Validar intento 1')]] },
  'Validar intento 1': { main: [[main('¿Válido?')]] },
  '¿Válido?': { main: [[main('Preparar informe')], [main('Borrador IA (reintento)')]] },
  'Modelo de chat (reintento)': { ai_languageModel: [[{ node: 'Borrador IA (reintento)', type: 'ai_languageModel', index: 0 }]] },
  'Borrador IA (reintento)': { main: [[main('Validar intento 2')]] },
  'Validar intento 2': { main: [[main('Preparar informe')]] },
  'Preparar informe': { main: [[main('Guardar informe (upsert)')]] },
  'Guardar informe (upsert)': { main: [[main('Responder 200')]] },
};

const wf = {
  name: 'ovp-borrador-informe',
  nodes,
  connections,
  pinData: {},
  settings: { executionOrder: 'v1' },
  meta: { templateCredsSetupCompleted: false },
  tags: [],
};
writeFileSync(join(dir, 'ovp-borrador-informe.json'), JSON.stringify(wf, null, 2) + '\n');
console.log(`ovp-borrador-informe.json: ${nodes.length} nodos`);
