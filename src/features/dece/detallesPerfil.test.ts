import { describe, expect, it } from 'vitest'
import { anioLectivo, distribuirAsistencia, mesesEntre, nombresIntereses, notasPorPeriodo, semanasLaborables } from './detallesPerfil'

describe('detalles del perfil', () => {
  it('muestra los cuatro estados de asistencia, incluidos los que no tienen registros', () => {
    expect(distribuirAsistencia([{ estado: 'presente' }, { estado: 'atraso' }])).toEqual([
      { etiqueta: 'Presentes', total: 1, porcentaje: 50 },
      { etiqueta: 'Atrasos', total: 1, porcentaje: 50 },
      { etiqueta: 'Faltas justificadas', total: 0, porcentaje: 0 },
      { etiqueta: 'Faltas injustificadas', total: 0, porcentaje: 0 },
    ])
    expect(distribuirAsistencia([]).every((fila) => fila.porcentaje === 0)).toBe(true)
  })

  it('traduce el código manteniendo el orden de los intereses', () => {
    expect(nombresIntereses('SIR')).toEqual(['Social', 'Investigador', 'Realista'])
  })
  it('agrupa el año lectivo Sierra de septiembre a agosto', () => {
    expect(anioLectivo('2025-08-31')).toBe('2024-2025')
    expect(anioLectivo('2025-09-01')).toBe('2025-2026')
    expect(anioLectivo('2026-08-31')).toBe('2025-2026')
  })

  it('incluye meses intermedios y dibuja solo los días de lunes a viernes', () => {
    expect(mesesEntre([{ fecha: '2026-01-05', estado: 'presente' }, { fecha: '2025-11-04', estado: 'atraso' }]))
      .toEqual(['2025-11', '2025-12', '2026-01'])
    const semanas = semanasLaborables('2026-06')
    expect(semanas[0]).toEqual(['2026-06-01', '2026-06-02', '2026-06-03', '2026-06-04', '2026-06-05'])
    expect(semanas.at(-1)).toEqual(['2026-06-29', '2026-06-30', null, null, null])
    expect(semanas.flat()).not.toContain('2026-06-06')
    expect(semanasLaborables('2026-02')[0][0]).toBe('2026-02-02')
  })

  it('ordena parciales por quimestre y conserva períodos sin notas', () => {
    expect(notasPorPeriodo([
      { materia: 'Matemática', nota: 8, quimestre: 2, parcial: 1 },
      { materia: 'Matemática', nota: 5, quimestre: 1, parcial: 2 },
      { materia: 'Matemática', nota: 7, quimestre: 1, parcial: 2 },
    ])).toEqual([null, 6, null, 8, null, null])
  })
})
