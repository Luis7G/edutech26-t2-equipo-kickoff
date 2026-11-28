// Alertas calculadas con reglas fijas (sin IA). Se muestran siempre, también cuando el DECE redacta a mano.

export type DatosAlertas = {
  asistencia_pct: number | null
  promedios: { materia: string; promedio: number }[]
  observacionesAnio: number
}

export type Alerta = { tipo: 'asistencia' | 'notas' | 'observaciones'; texto: string }

export const UMBRAL_ASISTENCIA = 85
export const UMBRAL_NOTA = 7

export function alertasAutomaticas({ asistencia_pct, promedios, observacionesAnio }: DatosAlertas) {
  const alertas: Alerta[] = []
  if (asistencia_pct !== null && asistencia_pct < UMBRAL_ASISTENCIA) {
    alertas.push({ tipo: 'asistencia', texto: `Asistencia de ${asistencia_pct} %, menor a ${UMBRAL_ASISTENCIA} %` })
  }
  const enRiesgo = promedios.filter((fila) => fila.promedio < UMBRAL_NOTA)
  if (enRiesgo.length) {
    const lista = enRiesgo.map((fila) => `${fila.materia} (${fila.promedio.toFixed(2)})`).join(', ')
    alertas.push({ tipo: 'notas', texto: `${enRiesgo.length === 1 ? 'Materia' : 'Materias'} con promedio menor a ${UMBRAL_NOTA}: ${lista}` })
  }
  if (observacionesAnio > 0) {
    alertas.push({ tipo: 'observaciones', texto: `${observacionesAnio} ${observacionesAnio === 1 ? 'observación docente' : 'observaciones docentes'} este año` })
  }
  const prioridad: 'alta' | 'media' | null = alertas.length >= 2 ? 'alta' : alertas.length === 1 ? 'media' : null
  return { alertas, prioridad }
}
