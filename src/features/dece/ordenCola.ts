// Orden de la cola de casos del DECE. Especificación: docs/spec.md, F5.

export type EstadoInforme = 'pendiente' | 'borrador' | 'redaccion_manual' | 'aprobado'

export type ItemCola = {
  estudiante_codigo: string
  estado: EstadoInforme
  tiene_senales: boolean
  actualizado_en: string
}

function grupo(i: ItemCola): number {
  if (i.estado === 'aprobado') return 4
  if (i.estado === 'borrador') return i.tiene_senales ? 0 : 1
  if (i.estado === 'redaccion_manual') return 2
  return 3
}

export function ordenarCola<T extends ItemCola>(items: T[]): T[] {
  return [...items].sort((a, b) => grupo(a) - grupo(b) || b.actualizado_en.localeCompare(a.actualizado_en))
}
