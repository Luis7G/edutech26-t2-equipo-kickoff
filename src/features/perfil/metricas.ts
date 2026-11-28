// Reglas del perfil. Especificación: docs/spec.md, F3.

const ASISTE = new Set(['presente', 'atraso'])

export function porcentajeAsistencia(registros: { estado: string }[]): number | null {
  if (registros.length === 0) return null
  const asistidos = registros.filter((r) => ASISTE.has(r.estado)).length
  return Math.round((asistidos / registros.length) * 1000) / 10
}

export function promediosPorMateria(notas: { materia: string; nota: number }[]): { materia: string; promedio: number }[] {
  const grupos = new Map<string, number[]>()
  for (const n of notas) grupos.set(n.materia, [...(grupos.get(n.materia) ?? []), Number(n.nota)])
  return [...grupos.entries()]
    .map(([materia, valores]) => ({
      materia,
      promedio: Math.round((valores.reduce((a, b) => a + b, 0) / valores.length) * 100) / 100,
    }))
    .sort((a, b) => a.materia.localeCompare(b.materia, 'es'))
}
