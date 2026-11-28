// Ejecutar: node --test n8n/tests/logica.test.js   (sin dependencias)
const test = require('node:test');
const assert = require('node:assert');
const vm = require('node:vm');
const { normalizarEntrada, prepararPerfil } = require('../lib/perfil.js');
const { validarInforme } = require('../lib/validar-informe.js');
const { construirPrompt } = require('../lib/prompt.js');
const perfilRpc = require('../ejemplos/perfil-para-informe-EST-049.json');
const respuestaValida = require('../ejemplos/respuesta-ia-valida.json');
const payload = require('../ejemplos/payload-webhook.json');
const workflow = require('../ovp-borrador-informe.json');

const copia = (o) => JSON.parse(JSON.stringify(o));
const validas = perfilRpc.evidencias_validas;
const nec = perfilRpc.estudiante.necesidad_educativa;

test('el ejemplo del webhook tiene la forma que envía avisar_n8n', () => {
  assert.deepStrictEqual(Object.keys(payload).sort(), ['estudiante_codigo', 'evaluacion_id']);
  assert.strictEqual(normalizarEntrada(payload).valido, true);
});

test('rechaza entradas sin uuid o con código de estudiante inválido', () => {
  assert.strictEqual(normalizarEntrada({}).valido, false);
  assert.strictEqual(normalizarEntrada({ evaluacion_id: 'abc', estudiante_codigo: 'EST-001' }).valido, false);
  const r = normalizarEntrada({ evaluacion_id: payload.evaluacion_id, estudiante_codigo: 'Juan' });
  assert.strictEqual(r.valido, false);
  assert.ok(r.errores.some(e => e.includes('EST-###')));
});

test('el perfil conserva evidencias_validas con los formatos de la base y no incluye nombres', () => {
  const r = prepararPerfil(copia(perfilRpc), payload);
  assert.strictEqual(r.encontrado, true);
  for (const id of ['RIASEC-ACTUAL', 'ASISTENCIA', 'RIASEC-2024-2025', 'NOTA-Matemática', 'OBS-101']) {
    assert.ok(r.evidencias_validas.includes(id), id);
  }
  const txt = JSON.stringify(r.perfil);
  assert.ok(!txt.includes('nombre'));
  assert.ok(!txt.includes('Tomás León'));
  assert.strictEqual(r.perfil.estudiante.codigo, 'EST-049');
});

test('perfil nulo (evaluación inexistente) no se envía a la IA', () => {
  assert.deepStrictEqual(prepararPerfil(null, payload), { encontrado: false });
  assert.deepStrictEqual(prepararPerfil([], payload), { encontrado: false });
});

test('rechaza un perfil de otro estudiante', () => {
  assert.throws(() => prepararPerfil(copia(perfilRpc), { estudiante_codigo: 'EST-001' }));
});

test('acepta una respuesta válida y devuelve exactamente la forma de ContenidoInforme', () => {
  const r = validarInforme(JSON.stringify(respuestaValida), validas, { necesidadEducativa: nec });
  assert.deepStrictEqual(r.errores, []);
  assert.strictEqual(r.valido, true);
  assert.deepStrictEqual(Object.keys(r.informe).sort(),
    ['ajustes_sesion', 'areas_para_explorar', 'foda', 'fortalezas', 'preguntas_sesion', 'resumen', 'senales']);
});

test('acepta JSON envuelto en bloque de código y senales vacías', () => {
  const sinSenales = { ...respuestaValida, senales: [] };
  const r = validarInforme('```json\n' + JSON.stringify(sinSenales) + '\n```', validas);
  assert.strictEqual(r.valido, true);
});

test('rechaza JSON sin los campos obligatorios (spec F4)', () => {
  const r = validarInforme('{"fortalezas":[{"texto":"x","evidencias":["ASISTENCIA"]}]}', validas);
  assert.strictEqual(r.valido, false);
  assert.ok(r.errores.some(e => e.includes('foda')));
  assert.ok(r.errores.some(e => e.includes('resumen')));
});

test('rechaza prioridades de señal inválidas', () => {
  const malo = copia(respuestaValida);
  malo.senales[0].prioridad = 'urgente';
  const r = validarInforme(JSON.stringify(malo), validas);
  assert.strictEqual(r.valido, false);
  assert.ok(r.errores.some(e => e.includes('prioridad')));
});

test('rechaza evidencias que no están en evidencias_validas, en señales, fortalezas y áreas', () => {
  const malo = copia(respuestaValida);
  malo.senales[0].evidencias = ['E999'];
  malo.fortalezas[0].evidencias = ['NOTA-Química'];
  malo.areas_para_explorar[0].evidencias = ['OBS-9999'];
  const r = validarInforme(JSON.stringify(malo), validas);
  assert.strictEqual(r.valido, false);
  for (const id of ['E999', 'NOTA-Química', 'OBS-9999']) assert.ok(r.errores.some(e => e.includes(id)), id);
});

test('rechaza fortalezas, áreas y señales sin ninguna evidencia', () => {
  const malo = copia(respuestaValida);
  malo.fortalezas[0].evidencias = [];
  malo.areas_para_explorar[0].evidencias = [];
  malo.senales[0].evidencias = [];
  const r = validarInforme(JSON.stringify(malo), validas);
  assert.strictEqual(r.errores.filter(e => e.includes('al menos una evidencia')).length, 3);
});

test('rechaza lenguaje de diagnóstico o carrera única, con o sin tildes', () => {
  for (const frase of ['Posible trastorno de atención', 'Presenta un DIAGNOSTICO previo', 'Debe estudiar Medicina', 'Su carrera es Ingeniería']) {
    const malo = copia(respuestaValida);
    malo.fortalezas[0].texto = frase;
    assert.strictEqual(validarInforme(JSON.stringify(malo), validas).valido, false, frase);
  }
});

test('la necesidad educativa solo puede aparecer en ajustes_sesion', () => {
  const ok = copia(respuestaValida);
  ok.ajustes_sesion = 'Por la dislexia registrada, dar las preguntas por escrito.';
  assert.strictEqual(validarInforme(JSON.stringify(ok), validas, { necesidadEducativa: nec }).valido, true);
  const malo = copia(respuestaValida);
  malo.fortalezas[0].texto = 'Supera su dislexia con constancia.';
  const r = validarInforme(JSON.stringify(malo), validas, { necesidadEducativa: nec });
  assert.strictEqual(r.valido, false);
  assert.ok(r.errores.some(e => e.includes('ajustes_sesion')));
});

test('rechaza texto que no es JSON', () => {
  assert.strictEqual(validarInforme('no sé', validas).valido, false);
  assert.strictEqual(validarInforme(undefined, validas).valido, false);
});

test('el prompt lista la forma de informe.ts, los ids válidos y los errores previos, sin nombres', () => {
  const { perfil } = prepararPerfil(copia(perfilRpc), payload);
  const p = construirPrompt(perfil, ['foda es obligatorio']);
  assert.ok(p.includes('"ajustes_sesion"') && p.includes('"senales"') && p.includes('"por_que"'));
  assert.ok(p.includes('NOTA-Matemática') && p.includes('OBS-101'));
  assert.ok(p.includes('foda es obligatorio'));
  assert.ok(!p.includes('Tomás León'));
});

test('workflow: usa las RPC de la base, el secreto del webhook y no trae secretos', () => {
  const nodos = Object.fromEntries(workflow.nodes.map(n => [n.name, n]));
  assert.strictEqual(nodos['Webhook evaluación guardada'].parameters.authentication, 'headerAuth');
  assert.ok(nodos['Leer perfil (perfil_para_informe)'].parameters.url.endsWith('/rest/v1/rpc/perfil_para_informe'));
  assert.ok(nodos['Guardar informe (guardar_informe)'].parameters.url.endsWith('/rest/v1/rpc/guardar_informe'));
  assert.ok(Object.values(nodos).every(n => n.type !== 'n8n-nodes-base.httpRequest' || n.parameters.method === 'POST'));
  const json = JSON.stringify(workflow);
  assert.ok(!/eyJ[A-Za-z0-9_-]{20,}/.test(json), 'no debe haber tokens JWT');
  for (const c of workflow.nodes.flatMap(n => Object.values(n.credentials || {}))) assert.strictEqual(c.id, 'REEMPLAZAR');
});

test('workflow: el código incrustado es el de lib/ (regenerar con build-workflow.mjs si falla)', () => {
  const fs = require('node:fs');
  const lib = f => fs.readFileSync(require.resolve('../lib/' + f), 'utf8').replace(/^module\.exports.*$/m, '').trim();
  const code = n => workflow.nodes.find(x => x.name === n).parameters.jsCode;
  assert.ok(code('Validar intento 1').includes(lib('validar-informe.js')));
  assert.ok(code('Validar intento 2').includes(lib('validar-informe.js')));
  assert.ok(code('Preparar perfil y prompt').includes(lib('perfil.js')));
  assert.ok(code('Preparar perfil y prompt').includes(lib('prompt.js')));
});

// Ejecuta los nodos Code del JSON exportado con un $ simulado, para probar el flujo de datos de punta a punta.
function ejecutarNodo(nombre, { entradas, entrada }) {
  const js = workflow.nodes.find(n => n.name === nombre).parameters.jsCode;
  const por = (n) => ({ first: () => ({ json: entradas[n][0] }), all: () => entradas[n].map(json => ({ json })) });
  const ctx = { $: por2(por), $input: { first: () => ({ json: entrada }) }, JSON, Date, Array, Set, Object, String, Number, RegExp, Error };
  return vm.runInNewContext(`(function(){${js}\n})()`, ctx);
}
function por2(por) { return (n) => por(n); }

test('workflow de punta a punta (nodos Code): borrador y redacción manual', () => {
  const entradas = { 'Webhook evaluación guardada': [{ body: payload }], 'Configuración': [{ modelo: 'gpt-4o-mini' }] };
  const [{ json: ent }] = ejecutarNodo('Normalizar entrada', { entradas, entrada: {} });
  assert.strictEqual(ent.valido, true);
  entradas['Normalizar entrada'] = [ent];
  entradas['Leer perfil (perfil_para_informe)'] = [copia(perfilRpc)];
  const [{ json: prep }] = ejecutarNodo('Preparar perfil y prompt', { entradas, entrada: {} });
  assert.strictEqual(prep.encontrado, true);
  entradas['Preparar perfil y prompt'] = [prep];

  // Intento 1 válido → borrador con contenido y sin error.
  const [{ json: v1 }] = ejecutarNodo('Validar intento 1', { entradas, entrada: { text: JSON.stringify(respuestaValida) } });
  assert.strictEqual(v1.valido, true);
  const [{ json: ok }] = ejecutarNodo('Preparar informe', { entradas, entrada: v1 });
  assert.strictEqual(ok.p_estado, 'borrador');
  assert.strictEqual(ok.p_modelo, 'gpt-4o-mini');
  assert.strictEqual(ok.p_error, null);
  assert.deepStrictEqual(Object.keys(ok).sort(), ['p_contenido', 'p_error', 'p_estado', 'p_evaluacion_id', 'p_modelo']);
  assert.strictEqual(ok.p_contenido.senales[0].prioridad, 'media');

  // Intento 1 inválido → prompt de reintento con los errores; intento 2 inválido → redaccion_manual.
  const [{ json: f1 }] = ejecutarNodo('Validar intento 1', { entradas, entrada: { text: '{"resumen":"x"}' } });
  assert.strictEqual(f1.valido, false);
  assert.ok(f1.prompt_reintento.includes('foda es obligatorio'));
  entradas['Validar intento 1'] = [f1];
  const [{ json: f2 }] = ejecutarNodo('Validar intento 2', { entradas, entrada: {} });
  assert.strictEqual(f2.valido, false);
  assert.strictEqual(f2.intentos, 2);
  const [{ json: manual }] = ejecutarNodo('Preparar informe', { entradas, entrada: f2 });
  assert.strictEqual(manual.p_estado, 'redaccion_manual');
  assert.strictEqual(manual.p_contenido, null);
  assert.ok(manual.p_error.length > 0);
});
