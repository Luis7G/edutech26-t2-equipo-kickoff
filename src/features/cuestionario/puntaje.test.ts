import { describe, expect, it } from 'vitest'
import { ITEMS } from './items'
import { calcularPuntaje, faltantes, type Respuestas } from './puntaje'

function respuestasCon(valorPorDimension: Partial<Record<string, number>>, base = 1): Respuestas {
  const r: Respuestas = {}
  for (const item of ITEMS) r[item.id] = valorPorDimension[item.dimension] ?? base
  return r
}

describe('ITEMS', () => {
  it('tiene 36 ítems, seis por dimensión, con id único', () => {
    expect(ITEMS).toHaveLength(36)
    for (const d of ['R', 'I', 'A', 'S', 'E', 'C']) {
      expect(ITEMS.filter((i) => i.dimension === d)).toHaveLength(6)
    }
    expect(new Set(ITEMS.map((i) => i.id)).size).toBe(36)
  })
})

describe('calcularPuntaje', () => {
  it('normaliza cada dimensión de 0 a 100', () => {
    const r = respuestasCon({ R: 4, I: 1, A: 2 }, 3)
    const p = calcularPuntaje(r)
    expect(p.dimensiones.R).toBe(100)
    expect(p.dimensiones.I).toBe(0)
    expect(p.dimensiones.A).toBe(33) // (12 - 6) / 18 = 33.3
    expect(p.dimensiones.S).toBe(67) // (18 - 6) / 18 = 66.7
  })

  it('el código son las tres dimensiones con mayor puntaje, en orden', () => {
    const r = respuestasCon({ S: 4, A: 3, E: 2 }, 1)
    expect(calcularPuntaje(r).codigo).toBe('SAE')
  })

  it('en empate usa el orden fijo RIASEC y lo indica', () => {
    const r = respuestasCon({ C: 4, I: 4, A: 4, S: 4 }, 1)
    const p = calcularPuntaje(r)
    expect(p.codigo).toBe('IAS')
    expect(p.hayEmpate).toBe(true)
  })

  it('sin empate en el código no marca empate', () => {
    const r = respuestasCon({ R: 4, I: 3, A: 2 }, 1)
    expect(calcularPuntaje(r).hayEmpate).toBe(false)
  })

  it('rechaza cuestionarios incompletos', () => {
    const r = respuestasCon({}, 2)
    delete r[ITEMS[5].id]
    expect(() => calcularPuntaje(r)).toThrow(/incompleto/i)
  })

  it('rechaza respuestas fuera de 1 a 4', () => {
    const r = respuestasCon({}, 2)
    r[ITEMS[0].id] = 5
    expect(() => calcularPuntaje(r)).toThrow(/fuera de rango/i)
  })
})

describe('faltantes', () => {
  it('devuelve los ítems sin responder en orden', () => {
    const r = respuestasCon({}, 2)
    delete r[ITEMS[3].id]
    delete r[ITEMS[0].id]
    expect(faltantes(r)).toEqual([ITEMS[0].id, ITEMS[3].id])
  })
})
