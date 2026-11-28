import { describe, expect, it } from 'vitest'
import { alertasAutomaticas } from './alertas'

describe('alertasAutomaticas', () => {
  it('sin factores no hay alertas ni prioridad', () => {
    expect(alertasAutomaticas({ asistencia_pct: 95, promedios: [{ materia: 'Lengua', promedio: 8 }], observacionesAnio: 0 }))
      .toEqual({ alertas: [], prioridad: null })
  })

  it('un factor da prioridad media', () => {
    const r = alertasAutomaticas({ asistencia_pct: 80.5, promedios: [], observacionesAnio: 0 })
    expect(r.prioridad).toBe('media')
    expect(r.alertas[0].texto).toBe('Asistencia de 80.5 %, menor a 85 %')
  })

  it('85 % exacto y nota 7 exacta no alertan', () => {
    expect(alertasAutomaticas({ asistencia_pct: 85, promedios: [{ materia: 'Física', promedio: 7 }], observacionesAnio: 0 }).prioridad).toBeNull()
  })

  it('dos o más factores dan prioridad alta y listan materias', () => {
    const r = alertasAutomaticas({
      asistencia_pct: null,
      promedios: [{ materia: 'Matemática', promedio: 6.2 }, { materia: 'Física', promedio: 6.75 }],
      observacionesAnio: 1,
    })
    expect(r.prioridad).toBe('alta')
    expect(r.alertas.map((a) => a.texto)).toEqual([
      'Materias con promedio menor a 7: Matemática (6.20), Física (6.75)',
      '1 observación docente este año',
    ])
  })
})
