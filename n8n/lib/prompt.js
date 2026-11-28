// Arma el prompt del borrador. Fuente única para el nodo Code "Preparar perfil y prompt".
// La forma pedida a la IA es exactamente la de src/types/informe.ts (ContenidoInforme).

const FORMA_JSON = '{"resumen":"...","fortalezas":[{"texto":"...","evidencias":["RIASEC-ACTUAL"]}],"areas_para_explorar":[{"area":"...","por_que":"...","evidencias":["NOTA-Matemática"]}],"foda":{"fortalezas":["..."],"oportunidades":["..."],"debilidades":["..."],"amenazas":["..."]},"preguntas_sesion":["..."],"senales":[{"texto":"...","prioridad":"alta","evidencias":["OBS-1"]}],"ajustes_sesion":"..."}';

function construirPrompt(perfil, erroresPrevios) {
  const reglas = [
    'Eres un asistente que ayuda al Departamento de Consejería Estudiantil (DECE) de un colegio de Ecuador a preparar un BORRADOR de informe de Orientación Vocacional y Profesional (OVP), según el Manual de OVP del Ministerio de Educación.',
    'El DECE revisará, corregirá y aprobará el informe. Tú no decides nada.',
    'Límites obligatorios: no diagnostiques, no menciones trastornos ni enfermedades, no infieras condiciones nuevas, no recomiendes una carrera única ni digas qué debe estudiar. Los resultados RIASEC son áreas para explorar, no etiquetas ni destinos.',
    'La necesidad educativa registrada solo sirve para sugerir cómo adaptar la sesión individual: menciónala únicamente en "ajustes_sesion".',
    'Cada fortaleza, área para explorar y señal debe citar en "evidencias" al menos un id de la lista evidencias_validas del perfil (por ejemplo "RIASEC-ACTUAL", "ASISTENCIA", "NOTA-Matemática", "OBS-12"). Usa los ids exactamente como aparecen. No inventes evidencias ni datos.',
    '"senales" son temas para conversar con prioridad (por ejemplo desmotivación, aislamiento, riesgo de abandono, muchas faltas): "prioridad" es "alta" o "media". Si no hay motivos en los datos, deja "senales" como lista vacía.',
    'Escribe en español claro, en segunda o tercera persona respetuosa, con frases cortas.',
    'Responde SOLO con un objeto JSON válido, sin texto adicional, con esta forma exacta (todos los campos son obligatorios):',
    FORMA_JSON,
  ];
  let prompt = reglas.join('\n') +
    '\n\nPERFIL (anonimizado, datos sintéticos):\n' + JSON.stringify(perfil, null, 2);
  if (erroresPrevios && erroresPrevios.length) {
    prompt += '\n\nTu respuesta anterior fue rechazada por estos motivos. Corrígelos y responde solo el JSON:\n- ' + erroresPrevios.join('\n- ');
  }
  return prompt;
}

module.exports = { construirPrompt, FORMA_JSON };
