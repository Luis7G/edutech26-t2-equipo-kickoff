import { describe, expect, it } from 'vitest'
import { distribuirAsistencia, nombresIntereses } from './detallesPerfil'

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
})
