import { describe, expect, it } from 'vitest'
import { porcentajeAsistencia, promediosPorMateria } from './metricas'

describe('porcentajeAsistencia', () => {
  it('cuenta presente y atraso como asistencia', () => {
    const registros = [
      { estado: 'presente' }, { estado: 'atraso' }, { estado: 'falta_justificada' }, { estado: 'falta_injustificada' },
    ]
    expect(porcentajeAsistencia(registros)).toBe(50)
  })

  it('redondea a un decimal', () => {
    const registros = [{ estado: 'presente' }, { estado: 'presente' }, { estado: 'falta_injustificada' }]
    expect(porcentajeAsistencia(registros)).toBe(66.7)
  })

  it('devuelve null sin registros', () => {
    expect(porcentajeAsistencia([])).toBeNull()
  })
})

describe('promediosPorMateria', () => {
  it('promedia las notas parciales de cada materia con dos decimales, ordenado por materia', () => {
    const notas = [
      { materia: 'Matemática', nota: 7 },
      { materia: 'Matemática', nota: 8.335 },
      { materia: 'Inglés', nota: 9 },
    ]
    expect(promediosPorMateria(notas)).toEqual([
      { materia: 'Inglés', promedio: 9 },
      { materia: 'Matemática', promedio: 7.67 },
    ])
  })
})
