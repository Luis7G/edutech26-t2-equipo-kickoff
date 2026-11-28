import { ORDEN_DIMENSIONES, type Dimension } from '../cuestionario/items'

export type InteresCurso = { curso: string; dimension: string; total: number }
export type FilaIntereses = { curso: string; total: number; partes: { dimension: Dimension; porcentaje: number }[] }

/** Agrupa los conteos de la RPC por curso, como porcentajes en orden RIASEC. */
export function agruparIntereses(datos: InteresCurso[], ordenCursos: string[]): FilaIntereses[] {
  const validas = new Set<string>(ORDEN_DIMENSIONES)
  return ordenCursos
    .map((curso) => {
      const filas = datos.filter((d) => d.curso === curso && validas.has(d.dimension))
      const total = filas.reduce((s, d) => s + d.total, 0)
      const partes = ORDEN_DIMENSIONES
        .map((dimension) => ({ dimension, total: filas.find((f) => f.dimension === dimension)?.total ?? 0 }))
        .filter((p) => p.total > 0)
        .map((p) => ({ dimension: p.dimension, porcentaje: Math.round((p.total / total) * 100) }))
      return { curso, total, partes }
    })
    .filter((f) => f.total > 0)
}
