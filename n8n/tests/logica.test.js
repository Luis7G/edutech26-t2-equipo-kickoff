// Ejecutar: node --test n8n/tests/
const test = require('node:test');
const assert = require('node:assert');
const { construirPerfil, porcentajeAsistencia, promediosPorMateria } = require('../lib/perfil.js');
const { validarInforme } = require('../lib/validar-informe.js');
const { construirPrompt } = require('../lib/prompt.js');
const ejemploPerfil = require('../ejemplos/entrada-perfil-EST-014.json');
const respuestaValida = require('../ejemplos/respuesta-ia-valida.json');

test('asistencia cuenta presente y atraso (spec F3)', () => {
  const r = [{ estado: 'presente' }, { estado: 'atraso' }, { estado: 'falta_injustificada' }, { estado: 'falta_justificada' }];
  assert.strictEqual(porcentajeAsistencia(r), 50);
  assert.strictEqual(porcentajeAsistencia([]), null);
});

test('promedio por materia con dos decimales y filtrado por año', () => {
  const notas = [
    { anio_lectivo: '2025-2026', materia: 'Matemática', nota: '7' },
    { anio_lectivo: '2025-2026', materia: 'Matemática', nota: '8.333' },
    { anio_lectivo: '2024-2025', materia: 'Matemática', nota: '1' },
  ];
  assert.deepStrictEqual(promediosPorMateria(notas, '2025-2026'), { 'Matemática': 7.67 });
});

test('el perfil no incluye nombres ni representante', () => {
  const { perfil, evidencias } = construirPerfil(ejemploPerfil);
  const txt = JSON.stringify({ perfil, evidencias });
  assert.ok(!txt.includes(ejemploPerfil.estudiante.nombre_ficticio));
  assert.ok(!txt.includes(ejemploPerfil.estudiante.representante_codigo));
  assert.strictEqual(perfil.estudiante_codigo, 'EST-014');
  assert.ok(evidencias.length > 0);
  assert.ok(evidencias.every((e, i) => e.id === `E${i + 1}`));
});

test('rechaza código de estudiante inválido', () => {
  assert.throws(() => construirPerfil({ estudiante: { codigo: 'Juan' } }));
});

test('acepta una respuesta válida con evidencias existentes', () => {
  const { evidencias } = construirPerfil(ejemploPerfil);
  const r = validarInforme(JSON.stringify(respuestaValida), evidencias);
  assert.deepStrictEqual(r.errores, []);
  assert.strictEqual(r.valido, true);
});

test('acepta JSON envuelto en bloque de código', () => {
  const { evidencias } = construirPerfil(ejemploPerfil);
  const r = validarInforme('```json\n' + JSON.stringify(respuestaValida) + '\n```', evidencias);
  assert.strictEqual(r.valido, true);
});

test('rechaza JSON sin campos obligatorios (spec F4)', () => {
  const r = validarInforme('{"fortalezas":["x"]}', []);
  assert.strictEqual(r.valido, false);
  assert.ok(r.errores.some(e => e.includes('foda')));
});

test('rechaza señales que citan evidencias inexistentes', () => {
  const { evidencias } = construirPerfil(ejemploPerfil);
  const malo = { ...respuestaValida, senales_para_conversar: [{ texto: 'x', evidencias: ['E999'] }] };
  const r = validarInforme(JSON.stringify(malo), evidencias);
  assert.strictEqual(r.valido, false);
  assert.ok(r.errores.some(e => e.includes('E999')));
});

test('rechaza lenguaje de diagnóstico', () => {
  const { evidencias } = construirPerfil(ejemploPerfil);
  const malo = { ...respuestaValida, fortalezas: ['Posible trastorno de atención'] };
  assert.strictEqual(validarInforme(JSON.stringify(malo), evidencias).valido, false);
});

test('rechaza texto que no es JSON', () => {
  assert.strictEqual(validarInforme('no sé', []).valido, false);
});

test('el prompt incluye los errores del intento anterior', () => {
  const { perfil, evidencias } = construirPerfil(ejemploPerfil);
  const p = construirPrompt(perfil, evidencias, ['foda es obligatorio']);
  assert.ok(p.includes('foda es obligatorio'));
  assert.ok(!p.includes(ejemploPerfil.estudiante.nombre_ficticio));
});
