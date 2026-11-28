import { describe, expect, it } from 'vitest'
import { filtrarObservaciones, paralelosDe } from './filtrosDocente'

const estudiantes = [
  { codigo: 'EST-014', nombre_ficticio: 'Luciana', curso: '8vo EGB', paralelo: 'A' },
  { codigo: 'EST-015', nombre_ficticio: 'Andrea', curso: '8vo EGB', paralelo: 'B' },
  { codigo: 'EST-090', nombre_ficticio: 'Adrián', curso: '10mo EGB', paralelo: 'A' },
]
const observaciones = estudiantes.map((e) => ({ fecha: '2025-10-01', estudiante_codigo: e.codigo }))
const mapa = new Map(estudiantes.map((e) => [e.codigo, e]))

describe('filtros del docente', () => {
  it('obtiene paralelos del curso o de todos los cursos', () => {
    expect(paralelosDe(estudiantes, '8vo EGB')).toEqual(['A', 'B'])
    expect(paralelosDe(estudiantes, '10mo EGB')).toEqual(['A'])
  })

  it('combina filtros y aplica un rango de fechas inclusivo', () => {
    const filtros = { desde: '2025-10-01', hasta: '2025-10-01', curso: '8vo EGB', paralelo: 'B', estudiante: '' }
    expect(filtrarObservaciones(observaciones, mapa, filtros)).toEqual([observaciones[1]])
    expect(filtrarObservaciones(observaciones, mapa, { ...filtros, estudiante: 'EST-014' })).toEqual([])
    expect(filtrarObservaciones(observaciones, mapa, { ...filtros, desde: '2025-10-02' })).toEqual([])
  })
})
