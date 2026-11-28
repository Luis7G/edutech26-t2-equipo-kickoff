import { describe, expect, it } from 'vitest'
import { agruparIntereses } from './resumen'

describe('agruparIntereses', () => {
  it('calcula el porcentaje por dimensión en cada curso, en orden RIASEC y en el orden de cursos dado', () => {
    const filas = agruparIntereses(
      [
        { curso: '9no EGB', dimension: 'S', total: 1 },
        { curso: '8vo EGB', dimension: 'C', total: 3 },
        { curso: '8vo EGB', dimension: 'R', total: 1 },
      ],
      ['8vo EGB', '9no EGB', '10mo EGB'],
    )
    expect(filas.map((f) => f.curso)).toEqual(['8vo EGB', '9no EGB', '10mo EGB'])
    expect(filas[0]).toEqual({ curso: '8vo EGB', total: 4, partes: [{ dimension: 'R', total: 1, porcentaje: 25 }, { dimension: 'C', total: 3, porcentaje: 75 }] })
    expect(filas[1].partes).toEqual([{ dimension: 'S', total: 1, porcentaje: 100 }])
  })

  it('ignora dimensiones desconocidas', () => {
    const filas = agruparIntereses([{ curso: '8vo EGB', dimension: 'X', total: 2 }, { curso: '8vo EGB', dimension: 'I', total: 2 }], ['8vo EGB'])
    expect(filas[0].partes).toEqual([{ dimension: 'I', total: 2, porcentaje: 100 }])
  })
})
