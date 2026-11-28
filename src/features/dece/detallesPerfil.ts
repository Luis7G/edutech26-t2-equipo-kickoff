import { DIMENSIONES, ORDEN_DIMENSIONES, type Dimension } from '../cuestionario/items'

export const ESTADOS_ASISTENCIA = {
  presente: 'Presentes',
  atraso: 'Atrasos',
  falta_justificada: 'Faltas justificadas',
  falta_injustificada: 'Faltas injustificadas',
} as const

export function distribuirAsistencia(registros: { estado: string }[]) {
  return Object.entries(ESTADOS_ASISTENCIA).map(([estado, etiqueta]) => {
    const total = registros.filter((registro) => registro.estado === estado).length
    return { etiqueta, total, porcentaje: registros.length ? total / registros.length * 100 : 0 }
  })
}

export function nombresIntereses(codigo: string): string[] {
  return [...codigo]
    .filter((letra): letra is Dimension => ORDEN_DIMENSIONES.includes(letra as Dimension))
    .map((letra) => DIMENSIONES[letra].nombre)
}

export const ANIO_LECTIVO_DEMO = '2025-2026'
export type RegistroAsistencia = { fecha: string; estado: keyof typeof ESTADOS_ASISTENCIA }
export type NotaParcial = { materia: string; nota: number; quimestre: number; parcial: number }

export function anioLectivo(fecha: string) {
  const anio = Number(fecha.slice(0, 4))
  const inicio = Number(fecha.slice(5, 7)) >= 9 ? anio : anio - 1
  return `${inicio}-${inicio + 1}`
}

export function mesesEntre(registros: RegistroAsistencia[]) {
  const meses = registros.map(({ fecha }) => fecha.slice(0, 7)).sort()
  if (!meses.length) return []
  const mes = new Date(`${meses[0]}-01T00:00:00Z`)
  const ultimo = meses.at(-1)!
  const opciones: string[] = []
  while (mes.toISOString().slice(0, 7) <= ultimo) {
    opciones.push(mes.toISOString().slice(0, 7))
    mes.setUTCMonth(mes.getUTCMonth() + 1)
  }
  return opciones
}

export function semanasLaborables(mes: string): (string | null)[][] {
  const cursor = new Date(`${mes}-01T00:00:00Z`)
  cursor.setUTCDate(1 - ((cursor.getUTCDay() + 6) % 7))
  const semanas: (string | null)[][] = []
  while (cursor.toISOString().slice(0, 7) <= mes) {
    const semana = Array.from({ length: 5 }, () => {
      const fecha = cursor.toISOString().slice(0, 10)
      cursor.setUTCDate(cursor.getUTCDate() + 1)
      return fecha.startsWith(mes) ? fecha : null
    })
    if (semana.some(Boolean)) semanas.push(semana)
    cursor.setUTCDate(cursor.getUTCDate() + 2)
  }
  return semanas
}

export const PERIODOS = [1, 2].flatMap((quimestre) => [1, 2, 3].map((parcial) => ({ quimestre, parcial })))

export function notasPorPeriodo(notas: NotaParcial[]) {
  return PERIODOS.map(({ quimestre, parcial }) => {
    const registros = notas.filter((nota) => nota.quimestre === quimestre && nota.parcial === parcial)
    return registros.length ? registros.reduce((suma, nota) => suma + Number(nota.nota), 0) / registros.length : null
  })
}
