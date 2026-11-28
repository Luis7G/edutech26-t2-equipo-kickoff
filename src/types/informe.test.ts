import { describe, expect, it } from 'vitest'
import { leerContenido, limpiarParaAprobar } from './informe'

describe('leerContenido', () => {
  it('completa campos faltantes con valores vacíos', () => {
    const c = leerContenido({ resumen: 'Hola' })
    expect(c.resumen).toBe('Hola')
    expect(c.senales).toEqual([])
    expect(c.foda.amenazas).toEqual([])
  })

  it('devuelve un informe vacío si el contenido es null o inválido', () => {
    expect(leerContenido(null).resumen).toBe('')
    expect(leerContenido({ fortalezas: 'no es lista' }).fortalezas).toEqual([])
  })

  it('normaliza una prioridad desconocida a media', () => {
    const c = leerContenido({ senales: [{ texto: 'x', prioridad: 'urgente', evidencias: ['OBS-1'] }] })
    expect(c.senales[0].prioridad).toBe('media')
  })
})

describe('limpiarParaAprobar', () => {
  it('quita líneas vacías y espacios de listas y textos', () => {
    const c = limpiarParaAprobar(leerContenido({
      resumen: '  Hola  ',
      preguntas_sesion: ['¿Uno?', '', '  ', ' ¿Dos? '],
      fortalezas: [{ texto: ' ', evidencias: [] }, { texto: 'Lidera', evidencias: ['OBS-1'] }],
      areas_para_explorar: [{ area: '', por_que: '', evidencias: [] }, { area: 'Ciencias', por_que: ' Le gusta ', evidencias: [] }],
      foda: { fortalezas: ['a', ''], oportunidades: [' '], debilidades: [], amenazas: ['b '] },
    }))
    expect(c.resumen).toBe('Hola')
    expect(c.preguntas_sesion).toEqual(['¿Uno?', '¿Dos?'])
    expect(c.fortalezas.map((f) => f.texto)).toEqual(['Lidera'])
    expect(c.areas_para_explorar).toEqual([{ area: 'Ciencias', por_que: 'Le gusta', evidencias: [] }])
    expect(c.foda).toEqual({ fortalezas: ['a'], oportunidades: [], debilidades: [], amenazas: ['b'] })
  })
})
