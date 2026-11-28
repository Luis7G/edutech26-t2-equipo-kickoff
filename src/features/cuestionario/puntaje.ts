// Reglas de puntaje RIASEC. Especificación: docs/spec.md, F2. Sin IA (docs/adr/0002).
import { ITEMS, ORDEN_DIMENSIONES, type Dimension } from './items'

export type Respuestas = Record<string, number>

export type Puntaje = {
  dimensiones: Record<Dimension, number>
  codigo: string
  hayEmpate: boolean
}

const ITEMS_POR_DIMENSION = 6
const MIN = 1
const MAX = 4

export function faltantes(respuestas: Respuestas): string[] {
  return ITEMS.filter((item) => respuestas[item.id] === undefined).map((item) => item.id)
}

export function calcularPuntaje(respuestas: Respuestas): Puntaje {
  const sinResponder = faltantes(respuestas)
  if (sinResponder.length > 0) {
    throw new Error(`Cuestionario incompleto: faltan ${sinResponder.join(', ')}`)
  }

  const sumas = Object.fromEntries(ORDEN_DIMENSIONES.map((d) => [d, 0])) as Record<Dimension, number>
  for (const item of ITEMS) {
    const valor = respuestas[item.id]
    if (!Number.isInteger(valor) || valor < MIN || valor > MAX) {
      throw new Error(`Respuesta fuera de rango en ${item.id}: ${valor}`)
    }
    sumas[item.dimension] += valor
  }

  const minimo = ITEMS_POR_DIMENSION * MIN
  const rango = ITEMS_POR_DIMENSION * (MAX - MIN)
  const dimensiones = Object.fromEntries(
    ORDEN_DIMENSIONES.map((d) => [d, Math.round(((sumas[d] - minimo) / rango) * 100)]),
  ) as Record<Dimension, number>

  // sort es estable: en empate se conserva el orden fijo RIASEC.
  const ordenadas = [...ORDEN_DIMENSIONES].sort((a, b) => dimensiones[b] - dimensiones[a])
  const codigo = ordenadas.slice(0, 3).join('')
  const hayEmpate = dimensiones[ordenadas[2]] === dimensiones[ordenadas[3]] ||
    new Set(ordenadas.slice(0, 3).map((d) => dimensiones[d])).size < 3

  return { dimensiones, codigo, hayEmpate }
}
