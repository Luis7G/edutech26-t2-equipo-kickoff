// Genera n8n/ovp-borrador-informe.json incrustando la lógica probada de n8n/lib/
// en los nodos Code. Así el workflow y las pruebas usan el mismo código.
// Uso: node n8n/scripts/build-workflow.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const dir = join(dirname(fileURLToPath(import.meta.url)), '..');
const lib = (f) => readFileSync(join(dir, 'lib', f), 'utf8').replace(/^module\.exports.*$/m, '').trim();

// URL de PostgREST: {supabase_url}/rest/v1/<ruta> (la URL se define una sola vez en el nodo Configuración).
const supaUrl = (path) => `={{ $('Configuración').first().json.supabase_url }}/rest/v1/${path}`;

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


// Llamada a una función RPC de Supabase (POST /rest/v1/rpc/<nombre>) con cuerpo JSON.
const rpc = (name, fn, jsonBody, position, node = {}) => http(name, supaUrl(`rpc/${fn}`), position, {
  parameters: {
    method: 'POST',
    sendBody: true,
    specifyBody: 'json',
    jsonBody,
  },
  node,
});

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
        { id: 'modelo', name: 'modelo', value: 'gpt-4o-mini', type: 'string' },
      ] },
      options: {},
    },
    name: 'Configuración', type: 'n8n-nodes-base.set', typeVersion: 3.4, position: pos(),
  },
  code('Normalizar entrada', `${lib('perfil.js')}

// --- Nodo: valida { evaluacion_id, estudiante_codigo } que envía el trigger avisar_n8n ---
const body = $('Webhook evaluación guardada').first().json.body || {};
return [{ json: normalizarEntrada(body) }];`, pos()),
  ifNode('¿Entrada válida?', '={{ $json.valido }}', { type: 'boolean', operation: 'true', singleValue: true }, '', pos()),
  respond('Responder 400', 400, "={{ { ok: false, errores: $('Normalizar entrada').first().json.errores } }}", [x, 500]),
  rpc('Leer perfil (perfil_para_informe)', 'perfil_para_informe',
    "={{ JSON.stringify({ p_evaluacion_id: $('Normalizar entrada').first().json.evaluacion_id }) }}", pos()),
  code('Preparar perfil y prompt', `${lib('perfil.js')}

${lib('prompt.js')}

// --- Nodo: deja el perfil sin nombres y arma el prompt con los ids de evidencias_validas ---
const entrada = $('Normalizar entrada').first().json;
const filas = $('Leer perfil (perfil_para_informe)').all().map(i => i.json).filter(r => r && Object.keys(r).length > 0);
const r = prepararPerfil(filas[0], entrada);
if (!r.encontrado) return [{ json: { encontrado: false, evaluacion_id: entrada.evaluacion_id } }];
return [{ json: {
  encontrado: true,
  evaluacion_id: entrada.evaluacion_id,
  estudiante_codigo: entrada.estudiante_codigo,
  perfil: r.perfil,
  evidencias_validas: r.evidencias_validas,
  prompt: construirPrompt(r.perfil),
} }];`, pos()),
  ifNode('¿Perfil encontrado?', '={{ $json.encontrado }}', { type: 'boolean', operation: 'true', singleValue: true }, '', pos()),
  respond('Responder 404', 404, "={{ { ok: false, mensaje: 'No existe la evaluación o no tiene perfil.' } }}", [x, 500]),
];

const chain = (name, textExpr, position) => ({
  parameters: { promptType: 'define', text: textExpr },
  name, type: '@n8n/n8n-nodes-langchain.chainLlm', typeVersion: 1.4, position,
  onError: 'continueRegularOutput',
});
const modelo = (name, position) => ({
  parameters: { model: "={{ $('Configuración').first().json.modelo }}", options: { temperature: 0.3, responseFormat: 'json_object' } },
  name, type: '@n8n/n8n-nodes-langchain.lmChatOpenAi', typeVersion: 1, position,
  credentials: { openAiApi: { id: 'REEMPLAZAR', name: 'Proveedor IA (OpenAI compatible)' } },
});

const validar = (fuente, intento) => `${lib('validar-informe.js')}

${lib('prompt.js')}

// --- Nodo: valida el intento ${intento} contra src/types/informe.ts y evidencias_validas ---
const ctx = $('${fuente}').first().json;
const respuesta = $input.first().json.text;
const r = validarInforme(respuesta, ctx.evidencias_validas, { necesidadEducativa: ctx.perfil.estudiante.necesidad_educativa });
return [{ json: {
  evaluacion_id: ctx.evaluacion_id, estudiante_codigo: ctx.estudiante_codigo,
  perfil: ctx.perfil, evidencias_validas: ctx.evidencias_validas,
  valido: r.valido, errores: r.errores, informe: r.informe, intentos: ${intento},
  prompt_reintento: construirPrompt(ctx.perfil, r.errores.length ? r.errores : ['No hubo respuesta del modelo']),
} }];`;

nodes.push(
  chain('Borrador IA', '={{ $json.prompt }}', pos()),
  modelo('Modelo de chat', [x, 520]),
  code('Validar intento 1', validar('Preparar perfil y prompt', 1), pos()),
  ifNode('¿Válido?', '={{ $json.valido }}', { type: 'boolean', operation: 'true', singleValue: true }, '', pos()),
);
const xIf = x;
nodes.push(
  chain('Borrador IA (reintento)', '={{ $json.prompt_reintento }}', [xIf + 240, 520]),
  modelo('Modelo de chat (reintento)', [xIf + 240, 740]),
  code('Validar intento 2', validar('Validar intento 1', 2), [xIf + 480, 520]),
);
x = xIf + 480;
nodes.push(
  code('Preparar informe', `// borrador si la IA pasó la validación; redaccion_manual tras dos fallas (spec F4).
// Argumentos de public.guardar_informe(p_evaluacion_id, p_estado, p_contenido, p_modelo, p_error).
const r = $input.first().json;
return [{ json: {
  p_evaluacion_id: r.evaluacion_id,
  p_estado: r.valido ? 'borrador' : 'redaccion_manual',
  p_contenido: r.valido ? r.informe : null,
  p_modelo: $('Configuración').first().json.modelo,
  p_error: r.valido ? null : r.errores.join('; ').slice(0, 1000),
} }];`, pos()),
  rpc('Guardar informe (guardar_informe)', 'guardar_informe', '={{ JSON.stringify($json) }}', pos(), { alwaysOutputData: true }),
  ifNode('¿Se guardó?', '={{ !!$json.evaluacion_id }}', { type: 'boolean', operation: 'true', singleValue: true }, '', pos()),
  respond('Responder 200', 200, "={{ { ok: true, evaluacion_id: $json.evaluacion_id, estado: $json.estado } }}", pos()),
  respond('Responder 409 (aprobado)', 409, "={{ { ok: false, mensaje: 'No se actualizó: el informe ya fue aprobado por el DECE o no existe.' } }}", [x - 240, 500]),
  {
    parameters: {
      content: '## OVP Digital · borrador de informe\nEl trigger `avisar_n8n` de Supabase llama a este webhook al insertar en `evaluaciones` con `{ evaluacion_id, estudiante_codigo }` y el encabezado `x-ovp-secret`.\n\n1. Rechaza peticiones sin el secreto.\n2. `perfil_para_informe` devuelve el perfil sin nombres y `evidencias_validas`.\n3. La IA redacta el contenido con la forma de `src/types/informe.ts`.\n4. Se valida (campos, evidencias existentes, sin diagnóstico).\n5. Reintenta una vez; si falla, `redaccion_manual`.\n6. `guardar_informe` guarda el estado, el contenido, el modelo y el error; nunca pisa un informe aprobado.\n\nEl DECE revisa y aprueba siempre.',
      height: 380, width: 460,
    },
    name: 'Nota', type: 'n8n-nodes-base.stickyNote', typeVersion: 1, position: [240, -160],
  },
);

const main = (to, idx = 0) => ({ node: to, type: 'main', index: idx });
const connections = {
  'Webhook evaluación guardada': { main: [[main('Configuración')]] },
  'Configuración': { main: [[main('Normalizar entrada')]] },
  'Normalizar entrada': { main: [[main('¿Entrada válida?')]] },
  '¿Entrada válida?': { main: [[main('Leer perfil (perfil_para_informe)')], [main('Responder 400')]] },
  'Leer perfil (perfil_para_informe)': { main: [[main('Preparar perfil y prompt')]] },
  'Preparar perfil y prompt': { main: [[main('¿Perfil encontrado?')]] },
  '¿Perfil encontrado?': { main: [[main('Borrador IA')], [main('Responder 404')]] },
  'Modelo de chat': { ai_languageModel: [[{ node: 'Borrador IA', type: 'ai_languageModel', index: 0 }]] },
  'Borrador IA': { main: [[main('Validar intento 1')]] },
  'Validar intento 1': { main: [[main('¿Válido?')]] },
  '¿Válido?': { main: [[main('Preparar informe')], [main('Borrador IA (reintento)')]] },
  'Modelo de chat (reintento)': { ai_languageModel: [[{ node: 'Borrador IA (reintento)', type: 'ai_languageModel', index: 0 }]] },
  'Borrador IA (reintento)': { main: [[main('Validar intento 2')]] },
  'Validar intento 2': { main: [[main('Preparar informe')]] },
  'Preparar informe': { main: [[main('Guardar informe (guardar_informe)')]] },
  'Guardar informe (guardar_informe)': { main: [[main('¿Se guardó?')]] },
  '¿Se guardó?': { main: [[main('Responder 200')], [main('Responder 409 (aprobado)')]] },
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
