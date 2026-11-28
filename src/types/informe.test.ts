import { describe, expect, it } from 'vitest'
import { leerContenido } from './informe'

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
