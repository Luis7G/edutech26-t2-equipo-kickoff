// Traduce los IDs de evidencia que cita la IA a textos legibles del perfil.

export type FuentesEvidencia = {
  asistencia_pct: number | null
  promedios: { materia: string; promedio: number }[]
  observaciones: { id: number; docente_codigo: string; texto: string }[]
  evaluaciones: { anio_lectivo: string; codigo_riasec: string }[]
}

export function describirEvidencia(id: string, f: FuentesEvidencia): string {
  if (id === 'ASISTENCIA') return f.asistencia_pct === null ? 'Asistencia: sin registros' : `Asistencia: ${f.asistencia_pct} %`
  if (id === 'RIASEC-ACTUAL') {
    const ultima = f.evaluaciones.at(-1)
    return ultima ? `RIASEC actual: ${ultima.codigo_riasec}` : 'RIASEC actual'
  }
  if (id.startsWith('RIASEC-')) {
    const anio = id.slice('RIASEC-'.length)
    const ev = f.evaluaciones.find((e) => e.anio_lectivo === anio)
    return ev ? `RIASEC ${anio}: ${ev.codigo_riasec}` : `RIASEC ${anio}`
  }
  if (id.startsWith('NOTA-')) {
    const materia = id.slice('NOTA-'.length)
    const p = f.promedios.find((x) => x.materia === materia)
    return p ? `${materia}: ${p.promedio.toFixed(2)}` : materia
  }
  if (id.startsWith('OBS-')) {
    const o = f.observaciones.find((x) => `OBS-${x.id}` === id)
    return o ? `${o.docente_codigo}: «${o.texto}»` : id
  }
  return id
}
