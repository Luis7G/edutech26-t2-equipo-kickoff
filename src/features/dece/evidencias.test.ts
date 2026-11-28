import { describe, expect, it } from 'vitest'
import { describirEvidencia, type FuentesEvidencia } from './evidencias'

const f: FuentesEvidencia = {
  asistencia_pct: 77.9,
  promedios: [{ materia: 'Matemática', promedio: 6.76 }],
  observaciones: [{ id: 135, docente_codigo: 'DOC-02', texto: 'Se le nota desmotivación.' }],
  docentes: [{ codigo: 'DOC-02', materia_principal: 'Matemática' }],
  evaluaciones: [{ anio_lectivo: '2024-2025', codigo_riasec: 'CSE' }, { anio_lectivo: '2025-2026', codigo_riasec: 'RIA' }],
}

describe('describirEvidencia', () => {
  it('describe asistencia, notas, observaciones y RIASEC', () => {
    expect(describirEvidencia('ASISTENCIA', f)).toEqual({ titulo: 'Asistencia: 77.9 %' })
    expect(describirEvidencia('NOTA-Matemática', f)).toEqual({ titulo: 'Matemática: 6.76 sobre 10' })
    expect(describirEvidencia('OBS-135', f)).toEqual({ titulo: 'Docente de Matemática · DOC-02', detalle: '«Se le nota desmotivación.»' })
    expect(describirEvidencia('RIASEC-2024-2025', f)).toEqual({ titulo: 'Intereses de 2024-2025', detalle: 'Convencional, Social, Emprendedor' })
    expect(describirEvidencia('RIASEC-ACTUAL', f)).toEqual({ titulo: 'Intereses actuales', detalle: 'Realista, Investigador, Artístico' })
  })

  it('identifica la referencia cuando no encuentra la evidencia', () => {
    expect(describirEvidencia('OBS-999', f)).toEqual({ titulo: 'Evidencia no disponible', detalle: 'OBS-999' })
  })
})
