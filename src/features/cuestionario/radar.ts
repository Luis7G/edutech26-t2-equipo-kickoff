import { ORDEN_DIMENSIONES, type Dimension } from './items'

export const CENTRO_RADAR = 150
export const RADIO_RADAR = 108

export function puntoRadar(indice: number, puntaje: number, radio = RADIO_RADAR) {
  const angulo = indice * Math.PI / 3 - Math.PI / 2
  const distancia = radio * Math.max(0, Math.min(100, puntaje)) / 100
  return {
    x: CENTRO_RADAR + Math.cos(angulo) * distancia,
    y: CENTRO_RADAR + Math.sin(angulo) * distancia,
  }
}

export function poligonoRadar(puntajes: number | Record<Dimension, number>) {
  return ORDEN_DIMENSIONES.map((d, i) => {
    const { x, y } = puntoRadar(i, typeof puntajes === 'number' ? puntajes : puntajes[d])
    return `${x},${y}`
  }).join(' ')
}
