import { describe, expect, it } from 'vitest'
import { ordenarCola, type ItemCola } from './ordenCola'

const item = (codigo: string, estado: ItemCola['estado'], tiene_senales = false, actualizado_en = '2026-11-28T10:00:00Z'): ItemCola =>
  ({ estudiante_codigo: codigo, estado, tiene_senales, actualizado_en })

describe('ordenarCola', () => {
  it('pone primero los borradores con señales, luego sin señales, luego pendientes y al final aprobados', () => {
    const cola = [
      item('EST-001', 'aprobado', true),
      item('EST-002', 'borrador'),
      item('EST-003', 'pendiente'),
      item('EST-004', 'borrador', true),
      item('EST-005', 'redaccion_manual'),
    ]
    expect(ordenarCola(cola).map((i) => i.estudiante_codigo)).toEqual(['EST-004', 'EST-002', 'EST-005', 'EST-003', 'EST-001'])
  })

  it('dentro del mismo grupo muestra primero lo más reciente', () => {
    const cola = [
      item('EST-010', 'borrador', true, '2026-11-28T09:00:00Z'),
      item('EST-011', 'borrador', true, '2026-11-28T11:00:00Z'),
    ]
    expect(ordenarCola(cola).map((i) => i.estudiante_codigo)).toEqual(['EST-011', 'EST-010'])
  })

  it('no modifica la lista original', () => {
    const cola = [item('EST-001', 'aprobado'), item('EST-002', 'borrador', true)]
    ordenarCola(cola)
    expect(cola[0].estudiante_codigo).toBe('EST-001')
  })
})
