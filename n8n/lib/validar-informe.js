// Valida la respuesta de la IA para el borrador de informe OVP (spec F4, ADR 0003).
// Fuente única: se incrusta en los nodos Code "Validar borrador" del workflow.

const TERMINOS_PROHIBIDOS = [
  'diagnóstico', 'diagnostico', 'trastorno', 'patología', 'patologia',
  'enfermedad', 'medicación', 'medicacion', 'debe estudiar', 'tu carrera es',
];

function extraerJson(texto) {
  if (texto && typeof texto === 'object') return texto;
  if (typeof texto !== 'string') throw new Error('Respuesta vacía');
  let t = texto.trim();
  const bloque = t.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (bloque) t = bloque[1].trim();
  const ini = t.indexOf('{');
  const fin = t.lastIndexOf('}');
  if (ini === -1 || fin === -1) throw new Error('No se encontró un objeto JSON');
  return JSON.parse(t.slice(ini, fin + 1));
}

function esListaDeTextos(v, min = 1) {
  return Array.isArray(v) && v.length >= min && v.every(x => typeof x === 'string' && x.trim().length > 0);
}

// Devuelve { valido, errores, informe }
function validarInforme(respuesta, evidencias) {
  const errores = [];
  let informe;
  try {
    informe = extraerJson(respuesta);
  } catch (e) {
    return { valido: false, errores: [`JSON inválido: ${e.message}`], informe: null };
  }
  const idsValidos = new Set((evidencias || []).map(e => e.id));

  if (!esListaDeTextos(informe.fortalezas)) errores.push('fortalezas debe ser una lista de textos no vacía');
  if (!esListaDeTextos(informe.areas_para_explorar)) errores.push('areas_para_explorar debe ser una lista de textos no vacía');
  if (!esListaDeTextos(informe.preguntas_sesion)) errores.push('preguntas_sesion debe ser una lista de textos no vacía');

  const foda = informe.foda;
  if (!foda || typeof foda !== 'object') {
    errores.push('foda es obligatorio');
  } else {
    for (const k of ['fortalezas', 'oportunidades', 'debilidades', 'amenazas']) {
      if (!esListaDeTextos(foda[k])) errores.push(`foda.${k} debe ser una lista de textos no vacía`);
    }
  }

  const senales = informe.senales_para_conversar;
  if (!Array.isArray(senales)) {
    errores.push('senales_para_conversar debe ser una lista (puede estar vacía)');
  } else {
    senales.forEach((s, i) => {
      if (!s || typeof s.texto !== 'string' || !s.texto.trim()) errores.push(`senales_para_conversar[${i}].texto es obligatorio`);
      if (!Array.isArray(s && s.evidencias) || s.evidencias.length === 0) {
        errores.push(`senales_para_conversar[${i}] debe citar al menos una evidencia`);
      } else {
        const inexistentes = s.evidencias.filter(id => !idsValidos.has(id));
        if (inexistentes.length) errores.push(`senales_para_conversar[${i}] cita evidencias inexistentes: ${inexistentes.join(', ')}`);
      }
    });
  }

  const texto = JSON.stringify(informe).toLowerCase();
  const prohibidos = TERMINOS_PROHIBIDOS.filter(t => texto.includes(t));
  if (prohibidos.length) errores.push(`Contiene términos fuera de los límites (diagnóstico o carrera única): ${prohibidos.join(', ')}`);

  return { valido: errores.length === 0, errores, informe };
}

module.exports = { validarInforme, extraerJson, TERMINOS_PROHIBIDOS };
