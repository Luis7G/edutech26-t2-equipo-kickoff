import { describe, expect, it } from 'vitest'
import { poligonoRadar, puntoRadar } from './radar'

describe('hexágono RIASEC', () => {
  it('empieza arriba y coloca los ejes de Holland en sentido horario', () => {
    expect(puntoRadar(0, 100)).toEqual({ x: 150, y: 42 })
    expect(puntoRadar(1, 100).x).toBeCloseTo(243.53)
    expect(puntoRadar(3, 100)).toEqual({ x: 150, y: 258 })
  })

  it('escala cada puntaje y lo limita al área del hexágono', () => {
    expect(puntoRadar(0, -10)).toEqual({ x: 150, y: 150 })
    expect(puntoRadar(0, 50)).toEqual({ x: 150, y: 96 })
    expect(puntoRadar(0, 110)).toEqual(puntoRadar(0, 100))
    const result = poligonoRadar({ R: 50, I: 0, A: 100, S: 100, E: 0, C: 0 }).split(' ')
    expect(result).toHaveLength(6)
    expect(result.slice(0, 2)).toEqual(['150,96', '150,150'])
  })
})
