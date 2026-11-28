import { nombresIntereses } from './detallesPerfil'

// Traduce los IDs de evidencia que cita la IA a textos legibles del perfil.

export type FuentesEvidencia = {
  asistencia_pct: number | null
  promedios: { materia: string; promedio: number }[]
  observaciones: { id: number; docente_codigo: string; texto: string }[]
  docentes?: { codigo: string; materia_principal: string }[]
  evaluaciones: { anio_lectivo: string; codigo_riasec: string }[]
}

export function etiquetaDocente(codigo: string, fuentes: FuentesEvidencia) {
  const materia = fuentes.docentes?.find((docente) => docente.codigo === codigo)?.materia_principal
  return materia ? `Docente de ${materia} · ${codigo}` : `Docente · ${codigo}`
}

export function describirEvidencia(id: string, fuentes: FuentesEvidencia): { titulo: string; detalle?: string } {
  if (id === 'ASISTENCIA') {
    return { titulo: fuentes.asistencia_pct === null ? 'Asistencia sin registros' : `Asistencia: ${fuentes.asistencia_pct} %` }
  }
  if (id.startsWith('RIASEC-')) {
    const anio = id.slice('RIASEC-'.length)
    const ev = anio === 'ACTUAL' ? fuentes.evaluaciones.at(-1) : fuentes.evaluaciones.find((e) => e.anio_lectivo === anio)
    return {
      titulo: anio === 'ACTUAL' ? 'Intereses actuales' : `Intereses de ${anio}`,
      detalle: ev ? nombresIntereses(ev.codigo_riasec).join(', ') : 'Sin evaluación disponible.',
    }
  }
  if (id.startsWith('NOTA-')) {
    const materia = id.slice('NOTA-'.length)
    const nota = fuentes.promedios.find((fila) => fila.materia === materia)
    return { titulo: nota ? `${materia}: ${nota.promedio.toFixed(2)} sobre 10` : materia }
  }
  if (id.startsWith('OBS-')) {
    const observacion = fuentes.observaciones.find((fila) => `OBS-${fila.id}` === id)
    if (observacion) {
      return { titulo: etiquetaDocente(observacion.docente_codigo, fuentes), detalle: `«${observacion.texto}»` }
    }
  }
  return { titulo: 'Evidencia no disponible', detalle: id }
}
