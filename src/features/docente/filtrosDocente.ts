export type EstudianteDocente = { codigo: string; nombre_ficticio: string; curso: string; paralelo: string }
const ORDEN_CURSOS = ['8vo EGB', '9no EGB', '10mo EGB', '1ro BGU', '2do BGU', '3ro BGU']

export function cursosDe(estudiantes: EstudianteDocente[]) {
  const valores = [...new Set(estudiantes.map((e) => e.curso))]
  return [...ORDEN_CURSOS.filter((curso) => valores.includes(curso)), ...valores.filter((curso) => !ORDEN_CURSOS.includes(curso)).sort()]
}

export function paralelosDe(estudiantes: EstudianteDocente[], curso: string) {
  return [...new Set(estudiantes.filter((e) => !curso || e.curso === curso).map((e) => e.paralelo))].sort()
}

type Filtros = { desde: string; hasta: string; curso: string; paralelo: string; estudiante: string }

export function filtrarObservaciones<T extends { fecha: string; estudiante_codigo: string }>(
  observaciones: T[],
  estudiantes: ReadonlyMap<string, EstudianteDocente>,
  filtros: Filtros,
) {
  const { desde, hasta, curso, paralelo, estudiante } = filtros
  return observaciones.filter((o) => {
    const datos = estudiantes.get(o.estudiante_codigo)
    return (!desde || o.fecha >= desde) && (!hasta || o.fecha <= hasta)
      && (!curso || datos?.curso === curso)
      && (!paralelo || datos?.paralelo === paralelo)
      && (!estudiante || o.estudiante_codigo === estudiante)
  })
}
