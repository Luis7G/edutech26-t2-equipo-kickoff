// Valida la respuesta de la IA para el borrador de informe OVP (spec F4, ADR 0003).
// La forma es la de src/types/informe.ts (ContenidoInforme); aquí es más estricta que el esquema zod del
// frontend (que rellena valores por defecto) porque un borrador incompleto debe reintentarse.
// Fuente única: se incrusta en los nodos Code "Validar intento 1/2" del workflow.

// Lenguaje clínico o de carrera única (ADR 0003). Se compara sin tildes ni mayúsculas.
const TERMINOS_PROHIBIDOS = [
  'diagnóstico', 'trastorno', 'patología', 'enfermedad', 'medicación', 'síndrome',
  'debe estudiar', 'tu carrera es', 'su carrera es', 'única carrera',
];

const PRIORIDADES = ['alta', 'media'];

function sinTildes(s) {
  return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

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

const esTexto = v => typeof v === 'string' && v.trim().length > 0;
const esListaDeTextos = (v, min = 1) => Array.isArray(v) && v.length >= min && v.every(esTexto);
// Todos los textos (valores string) de un objeto anidado.
const textos = v => typeof v === 'string' ? [v] : (v && typeof v === 'object' ? Object.values(v).flatMap(textos) : []);
const limpiarLista = l => l.map(x => x.trim());

// Devuelve { valido, errores, informe }. `informe` es el contenido limpio, con exactamente los campos de ContenidoInforme.
// `evidenciasValidas` es la lista evidencias_validas que devolvió perfil_para_informe.
// `opciones.necesidadEducativa` (opcional): su nombre solo puede aparecer en ajustes_sesion.
function validarInforme(respuesta, evidenciasValidas, opciones) {
  const errores = [];
  let r;
  try {
    r = extraerJson(respuesta);
  } catch (e) {
    return { valido: false, errores: [`JSON inválido: ${e.message}`], informe: null };
  }
  if (!r || typeof r !== 'object' || Array.isArray(r)) {
    return { valido: false, errores: ['La respuesta debe ser un objeto JSON'], informe: null };
  }
  const idsValidos = new Set(evidenciasValidas || []);

  const evidencias = (ruta, lista, obligatoria) => {
    if (!Array.isArray(lista) || !lista.every(esTexto)) {
      errores.push(`${ruta}.evidencias debe ser una lista de ids de texto`);
      return [];
    }
    if (obligatoria && lista.length === 0) errores.push(`${ruta} debe citar al menos una evidencia de evidencias_validas`);
    const inexistentes = lista.filter(id => !idsValidos.has(id));
    if (inexistentes.length) errores.push(`${ruta} cita evidencias inexistentes: ${inexistentes.join(', ')}`);
    return limpiarLista(lista);
  };
  const objetos = (nombre, lista, min) => {
    if (!Array.isArray(lista) || lista.length < min || !lista.every(x => x && typeof x === 'object' && !Array.isArray(x))) {
      errores.push(`${nombre} debe ser una lista de objetos${min ? ' no vacía' : ' (puede estar vacía)'}`);
      return [];
    }
    return lista;
  };

  const informe = {};
  if (esTexto(r.resumen)) informe.resumen = r.resumen.trim();
  else errores.push('resumen debe ser un texto no vacío');

  informe.fortalezas = objetos('fortalezas', r.fortalezas, 1).map((f, i) => {
    if (!esTexto(f.texto)) errores.push(`fortalezas[${i}].texto es obligatorio`);
    return { texto: esTexto(f.texto) ? f.texto.trim() : '', evidencias: evidencias(`fortalezas[${i}]`, f.evidencias, true) };
  });

  informe.areas_para_explorar = objetos('areas_para_explorar', r.areas_para_explorar, 1).map((a, i) => {
    if (!esTexto(a.area)) errores.push(`areas_para_explorar[${i}].area es obligatorio`);
    if (!esTexto(a.por_que)) errores.push(`areas_para_explorar[${i}].por_que es obligatorio`);
    return {
      area: esTexto(a.area) ? a.area.trim() : '',
      por_que: esTexto(a.por_que) ? a.por_que.trim() : '',
      evidencias: evidencias(`areas_para_explorar[${i}]`, a.evidencias, true),
    };
  });

  const foda = r.foda;
  informe.foda = { fortalezas: [], oportunidades: [], debilidades: [], amenazas: [] };
  if (!foda || typeof foda !== 'object' || Array.isArray(foda)) {
    errores.push('foda es obligatorio');
  } else {
    for (const k of Object.keys(informe.foda)) {
      if (esListaDeTextos(foda[k])) informe.foda[k] = limpiarLista(foda[k]);
      else errores.push(`foda.${k} debe ser una lista de textos no vacía`);
    }
  }

  if (esListaDeTextos(r.preguntas_sesion)) informe.preguntas_sesion = limpiarLista(r.preguntas_sesion);
  else { informe.preguntas_sesion = []; errores.push('preguntas_sesion debe ser una lista de textos no vacía'); }

  informe.senales = objetos('senales', r.senales, 0).map((s, i) => {
    if (!esTexto(s.texto)) errores.push(`senales[${i}].texto es obligatorio`);
    if (!PRIORIDADES.includes(s.prioridad)) errores.push(`senales[${i}].prioridad debe ser "alta" o "media"`);
    return {
      texto: esTexto(s.texto) ? s.texto.trim() : '',
      prioridad: PRIORIDADES.includes(s.prioridad) ? s.prioridad : 'media',
      evidencias: evidencias(`senales[${i}]`, s.evidencias, true),
    };
  });

  if (typeof r.ajustes_sesion === 'string') informe.ajustes_sesion = r.ajustes_sesion.trim();
  else { informe.ajustes_sesion = ''; errores.push('ajustes_sesion debe ser un texto (puede estar vacío)'); }

  // Lenguaje clínico o de carrera única en cualquier parte del borrador.
  const texto = sinTildes(JSON.stringify(informe));
  const prohibidos = TERMINOS_PROHIBIDOS.filter(t => texto.includes(sinTildes(t)));
  if (prohibidos.length) errores.push(`Contiene términos fuera de los límites (diagnóstico o carrera única): ${prohibidos.join(', ')}`);

  // La necesidad educativa registrada solo puede usarse para ajustar la sesión (ADR 0003).
  const nec = opciones && opciones.necesidadEducativa;
  if (nec && sinTildes(nec) !== 'ninguna') {
    const resto = { ...informe, ajustes_sesion: '' };
    const patron = new RegExp('(^|[^a-z0-9])' + sinTildes(nec).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^a-z0-9]|$)');
    if (textos(resto).some(t => patron.test(sinTildes(t)))) {
      errores.push('La necesidad educativa registrada solo puede mencionarse en ajustes_sesion, no en el resto del informe');
    }
  }

  return { valido: errores.length === 0, errores, informe };
}

module.exports = { validarInforme, extraerJson, TERMINOS_PROHIBIDOS };
