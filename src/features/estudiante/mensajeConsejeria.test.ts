import { describe, expect, it } from 'vitest'
import { leerContenido } from '../../types/informe'
import { prepararMensajeConsejeria } from './mensajeConsejeria'

describe('mensaje de consejería para el estudiante', () => {
  it('usa la primera frase completa, limita las fortalezas y omite los campos internos', () => {
    const mensaje = prepararMensajeConsejeria(leerContenido({
      resumen: '  En 8.º EGB subiste tu promedio a 8.5.\n Sigue explorando tus intereses. ',
      fortalezas: [{ texto: 'Curiosidad' }, { texto: '  ' }, { texto: 'Curiosidad' }, { texto: 'Colaboración' }, { texto: ' Constancia ' }, { texto: 'Otra' }],
      areas_para_explorar: [{ area: ' Ciencias ', por_que: ' Disfrutas experimentar. ' }],
      preguntas_sesion: ['Solo para consejería'],
      senales: [{ texto: 'Solo para consejería', prioridad: 'media' }],
    }))

    expect(mensaje).toEqual({
      resumen: 'En 8.º EGB subiste tu promedio a 8.5.',
      fortalezas: ['Curiosidad', 'Colaboración', 'Constancia'],
      areas: ['Ciencias'],
    })
  })

  it('dirige al estudiante una apertura institucional y quita el código', () => {
    const mensaje = prepararMensajeConsejeria(leerContenido({
      resumen: 'El estudiante EST-082 presenta un perfil con altas puntuaciones en las dimensiones Realista e Investigador. Tuvo interés en la ciencia.',
    }))

    expect(mensaje.resumen).toBe('Obtuviste puntajes altos en Realista e Investigador.')
  })

  it('presenta un saludo neutral si falta un resumen y usa solo las fortalezas disponibles', () => {
    const mensaje = prepararMensajeConsejeria(leerContenido({
      resumen: ' ',
      fortalezas: [{ texto: 'Curiosidad' }],
      areas_para_explorar: [{ area: ' ', por_que: '' }],
    }))

    expect(mensaje.resumen).toBe('Tu consejera revisó tus resultados y quiere conversar contigo sobre tus intereses.')
    expect(mensaje.fortalezas).toEqual(['Curiosidad'])
    expect(mensaje.areas).toEqual([])
  })
})
