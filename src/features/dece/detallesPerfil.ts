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
