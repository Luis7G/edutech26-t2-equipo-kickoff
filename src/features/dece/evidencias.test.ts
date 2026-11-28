import { describe, expect, it } from 'vitest'
import { describirEvidencia, type FuentesEvidencia } from './evidencias'

const f: FuentesEvidencia = {
  asistencia_pct: 77.9,
  promedios: [{ materia: 'Matemática', promedio: 6.76 }],
  observaciones: [{ id: 135, docente_codigo: 'DOC-02', texto: 'Se le nota desmotivación.' }],
  evaluaciones: [{ anio_lectivo: '2024-2025', codigo_riasec: 'CSE' }, { anio_lectivo: '2025-2026', codigo_riasec: 'RIA' }],
}

describe('describirEvidencia', () => {
  it('describe asistencia, notas, observaciones y RIASEC', () => {
    expect(describirEvidencia('ASISTENCIA', f)).toBe('Asistencia: 77.9 %')
    expect(describirEvidencia('NOTA-Matemática', f)).toBe('Matemática: 6.76')
    expect(describirEvidencia('OBS-135', f)).toBe('DOC-02: «Se le nota desmotivación.»')
    expect(describirEvidencia('RIASEC-2024-2025', f)).toBe('RIASEC 2024-2025: CSE')
    expect(describirEvidencia('RIASEC-ACTUAL', f)).toBe('RIASEC actual: RIA')
  })

  it('devuelve el ID si no encuentra la evidencia', () => {
    expect(describirEvidencia('OBS-999', f)).toBe('OBS-999')
  })
})
