import { describe, expect, it } from 'vitest'
import { crearObservacionesCsv, validarObservacionesCsv } from './observacionesCsv'

const codigos = new Set(['EST-014'])
const hoy = '2026-11-28'
const validar = (texto: string) => validarObservacionesCsv(texto, codigos, hoy)
const cabecera = 'codigo_estudiante,fecha,observacion\n'

describe('observaciones CSV', () => {
  it('lee BOM, comas, comillas escapadas y saltos en las observaciones', () => {
    const filas = [{ estudiante_codigo: 'EST-014', fecha: '2024-02-29', texto: 'Dijo "sí", luego\nexplicó el ejercicio.' }]
    expect(validar(crearObservacionesCsv(filas))).toEqual({ filas, errores: [] })
  })

  it('indica la línea real y todos los problemas de una fila', () => {
    const resultado = validar(cabecera + 'EST-014,2024-02-29,"Línea uno\ny dos"\nEST-999,2026-02-30,no\nEST-014,2026-11-29,Observación válida')
    expect(resultado.filas).toHaveLength(1)
    expect(resultado.errores).toEqual([
      { fila: 4, mensaje: 'El código de estudiante no existe. Escribe una fecha válida en formato AAAA-MM-DD. La observación debe tener entre 5 y 600 caracteres.' },
      { fila: 5, mensaje: 'La fecha debe ser de hoy o de un día anterior.' },
    ])
  })

  it('rechaza cabeceras, comillas incompletas, columnas extras y observaciones de más de 600 caracteres', () => {
    expect(validar('codigo,fecha,texto').errores[0].fila).toBe(1)
    expect(validar(cabecera + 'EST-014,2026-11-28,"abierta').errores[0].fila).toBe(2)
    expect(validar(cabecera + 'EST-014,2026-11-28,una coma, más').errores[0].fila).toBe(2)
    expect(validar(cabecera + `EST-014,2026-11-28,${'a'.repeat(601)}`).errores[0].fila).toBe(2)
    expect(validar(cabecera).errores[0].fila).toBe(2)
  })

  it('exporta texto que parece una fórmula como texto literal', () => {
    expect(crearObservacionesCsv([{ estudiante_codigo: 'EST-014', fecha: hoy, texto: '=1+2+3' }])).toContain('"\'=1+2+3"')
  })
})
