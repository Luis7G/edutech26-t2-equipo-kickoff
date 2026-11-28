// Prepara el perfil que devuelve la función de Supabase public.perfil_para_informe
// (ver supabase/migrations/20261128090000_n8n_integracion.sql y 20261128100000_integridad_evaluaciones.sql).
// La base ya calcula promedios (2 decimales, año lectivo de la evaluación), asistencia y los ids de evidencia;
// este archivo NO los recalcula: solo comprueba la forma y deja lo que se envía a la IA.
// Fuente única: se incrusta en el nodo Code "Preparar perfil y prompt" (ver scripts/build-workflow.mjs).

// Prefijos de evidencia que genera la base: RIASEC-ACTUAL, ASISTENCIA, RIASEC-<año>, NOTA-<materia>, OBS-<id>.
const PATRON_EVIDENCIA = /^(RIASEC-ACTUAL|ASISTENCIA|RIASEC-.+|NOTA-.+|OBS-.+)$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Valida el cuerpo del webhook que envía el trigger avisar_n8n: { evaluacion_id, estudiante_codigo }.
function normalizarEntrada(body) {
  const b = body && typeof body === 'object' ? body : {};
  const evaluacion_id = typeof b.evaluacion_id === 'string' ? b.evaluacion_id.trim() : '';
  const estudiante_codigo = typeof b.estudiante_codigo === 'string' ? b.estudiante_codigo.trim() : '';
  const errores = [];
  if (!UUID.test(evaluacion_id)) errores.push('evaluacion_id debe ser un uuid');
  if (!/^EST-\d{3}$/.test(estudiante_codigo)) errores.push('estudiante_codigo debe tener el formato EST-###');
  return { valido: errores.length === 0, errores, evaluacion_id, estudiante_codigo };
}

// La respuesta de PostgREST para una función que devuelve jsonb es el objeto (o null si no existe la evaluación).
// Devuelve { encontrado: false } si no hay perfil, o { encontrado: true, perfil, evidencias_validas }.
function prepararPerfil(respuesta, entrada) {
  let raw = Array.isArray(respuesta) ? respuesta[0] : respuesta;
  if (raw && typeof raw === 'object' && raw.perfil_para_informe && !raw.evidencias_validas) raw = raw.perfil_para_informe;
  if (!raw || typeof raw !== 'object' || !Array.isArray(raw.evidencias_validas)) return { encontrado: false };
  if (!raw.estudiante || !/^EST-\d{3}$/.test(raw.estudiante.codigo || '')) {
    throw new Error('El perfil no trae un estudiante con código EST-###');
  }
  if (entrada && entrada.estudiante_codigo && raw.estudiante.codigo !== entrada.estudiante_codigo) {
    throw new Error('El estudiante del perfil no coincide con el del webhook');
  }
  const evidencias_validas = [...new Set(raw.evidencias_validas.filter(id => typeof id === 'string' && PATRON_EVIDENCIA.test(id)))];

  // A la IA solo van códigos, puntajes, promedios, asistencia y observaciones (nunca nombres).
  const perfil = {
    estudiante: {
      codigo: raw.estudiante.codigo,
      curso: raw.estudiante.curso || null,
      necesidad_educativa: raw.estudiante.necesidad_educativa || 'ninguna',
    },
    evaluacion_actual: raw.evaluacion_actual || null,
    historial_riasec: raw.historial_riasec || [],
    promedios: raw.promedios || [],
    asistencia_pct: raw.asistencia_pct === undefined ? null : raw.asistencia_pct,
    observaciones: (raw.observaciones || []).map(o => ({
      id: o.id,
      docente_codigo: o.docente_codigo,
      materia_principal: o.materia_principal,
      fecha: o.fecha,
      texto: String(o.texto || '').slice(0, 500),
    })),
    evidencias_validas,
  };
  return { encontrado: true, perfil, evidencias_validas };
}

module.exports = { normalizarEntrada, prepararPerfil, PATRON_EVIDENCIA };
