// Construye el perfil anonimizado del estudiante y el mapa de evidencias.
// Fuente única: este archivo se incrusta en el nodo Code "Construir perfil" del
// workflow (ver scripts/build-workflow.mjs). No usa dependencias externas.

const DIMENSIONES = ['R', 'I', 'A', 'S', 'E', 'C'];
const NOMBRES_DIM = {
  R: 'Realista', I: 'Investigador', A: 'Artístico',
  S: 'Social', E: 'Emprendedor', C: 'Convencional',
};

function redondear2(n) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

// spec F3: asistencia = (presente + atraso) / días registrados × 100
function porcentajeAsistencia(registros) {
  if (!registros || registros.length === 0) return null;
  const asistidos = registros.filter(r => r.estado === 'presente' || r.estado === 'atraso').length;
  return redondear2((asistidos / registros.length) * 100);
}

// spec F3: promedio por materia = media de parciales del año lectivo, 2 decimales
function promediosPorMateria(notas, anioLectivo) {
  const porMateria = {};
  for (const n of notas || []) {
    if (anioLectivo && n.anio_lectivo !== anioLectivo) continue;
    const v = Number(n.nota);
    if (Number.isNaN(v)) continue;
    (porMateria[n.materia] = porMateria[n.materia] || []).push(v);
  }
  const salida = {};
  for (const [materia, vals] of Object.entries(porMateria)) {
    salida[materia] = redondear2(vals.reduce((a, b) => a + b, 0) / vals.length);
  }
  return salida;
}

// Recibe filas de Supabase y devuelve { perfil, evidencias }.
// Nunca copia nombre_ficticio ni representante_codigo: a la IA solo van códigos.
function construirPerfil({ estudiante, evaluacion, notas, asistencia, observaciones }) {
  if (!estudiante || !/^EST-\d{3}$/.test(estudiante.codigo || '')) {
    throw new Error('Estudiante inválido o sin código EST-###');
  }
  const evidencias = [];
  const agregar = (tipo, detalle, valor) => {
    const id = `E${evidencias.length + 1}`;
    evidencias.push({ id, tipo, detalle, valor });
    return id;
  };

  const puntajes = (evaluacion && evaluacion.puntajes) || {};
  for (const d of DIMENSIONES) {
    if (puntajes[d] !== undefined) agregar('puntaje_riasec', NOMBRES_DIM[d], puntajes[d]);
  }
  const codigoRiasec = (evaluacion && evaluacion.codigo) || null;

  const anio = (evaluacion && evaluacion.anio_lectivo) || '2025-2026';
  const promedios = promediosPorMateria(notas, anio);
  for (const [materia, prom] of Object.entries(promedios)) {
    agregar('promedio_materia', materia, prom);
  }

  const asist = porcentajeAsistencia(asistencia);
  if (asist !== null) agregar('asistencia', 'Porcentaje de asistencia', asist);

  for (const o of observaciones || []) {
    agregar('observacion_docente', `${o.docente_codigo || 'DOC-??'} · ${o.fecha || ''}`.trim(), String(o.texto || '').slice(0, 500));
  }

  const perfil = {
    estudiante_codigo: estudiante.codigo,
    curso: estudiante.curso || null,
    paralelo: estudiante.paralelo || null,
    // Contexto para ajustar la sesión (ADR 0003). La IA no infiere condiciones nuevas.
    necesidad_educativa_registrada: estudiante.necesidad_educativa || 'ninguna',
    anio_lectivo: anio,
    codigo_riasec: codigoRiasec,
    puntajes_riasec: puntajes,
    promedios_por_materia: promedios,
    porcentaje_asistencia: asist,
    total_observaciones: (observaciones || []).length,
  };
  return { perfil, evidencias };
}

module.exports = { construirPerfil, porcentajeAsistencia, promediosPorMateria, DIMENSIONES, NOMBRES_DIM };
