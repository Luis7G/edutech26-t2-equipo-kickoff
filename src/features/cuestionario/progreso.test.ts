import { describe, expect, it } from 'vitest'
import { ACTIVIDADES, atajoActividad, claveProgreso, leerProgreso, moverActividad } from './progreso'

describe('progreso del cuestionario', () => {
  it('intercala las dimensiones de las actividades', () => {
    expect(ACTIVIDADES.slice(0, 7).map(({ id }) => id)).toEqual(['R1', 'I1', 'A1', 'S1', 'E1', 'C1', 'R2'])
  })

  it('restaura respuestas y posición, con claves por estudiante y período', () => {
    const progreso = { respuestas: { R1: 4, I1: 3 }, indice: 1 }
    expect(leerProgreso(JSON.stringify(progreso))).toEqual(progreso)
    expect(claveProgreso('EST-014', '2025-2026')).not.toBe(claveProgreso('EST-082', '2025-2026'))
    expect(claveProgreso('EST-014', '2025-2026')).not.toBe(claveProgreso('EST-014', '2026-2027'))
  })

  it('descarta datos inválidos y evita restaurar más allá de la primera pendiente', () => {
    expect(leerProgreso('{')).toEqual({ respuestas: {}, indice: 0 })
    expect(leerProgreso('{"respuestas":{"R1":3,"I1":9,"desconocida":1},"indice":999}'))
      .toEqual({ respuestas: { R1: 3 }, indice: 1 })
  })

  it('solo permite avanzar desde una actividad respondida', () => {
    const respuestas = { R1: 4 }
    expect(moverActividad({ respuestas, indice: 0 }, -1)).toBe(0)
    expect(moverActividad({ respuestas, indice: 0 }, 1)).toBe(1)
    expect(moverActividad({ respuestas, indice: 1 }, 1)).toBe(1)
    expect(moverActividad({ respuestas, indice: 1 }, -1)).toBe(0)
  })
})

describe('atajos de la actividad', () => {
  const evento = { altKey: false, ctrlKey: false, metaKey: false, shiftKey: false, repeat: false, defaultPrevented: false, isComposing: false }

  it('distingue anterior, siguiente y las respuestas de 1 a 4', () => {
    expect(atajoActividad({ ...evento, key: 'ArrowLeft' })).toBe('anterior')
    expect(atajoActividad({ ...evento, key: 'ArrowRight' })).toBe('siguiente')
    expect(atajoActividad({ ...evento, key: '4' })).toBe(4)
    expect(atajoActividad({ ...evento, key: '5' })).toBeNull()
  })

  it('respeta los atajos del navegador y las pulsaciones ya manejadas', () => {
    expect(atajoActividad({ ...evento, key: 'ArrowLeft', altKey: true })).toBeNull()
    expect(atajoActividad({ ...evento, key: 'ArrowRight', defaultPrevented: true })).toBeNull()
    expect(atajoActividad({ ...evento, key: '1', repeat: true })).toBeNull()
  })
})
