import { ITEMS } from './items'
import type { Respuestas } from './puntaje'

export const ACTIVIDADES = [...ITEMS].sort((a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1)))

export type Progreso = { respuestas: Respuestas; indice: number }

type EventoAtajo = Pick<KeyboardEvent, 'key' | 'altKey' | 'ctrlKey' | 'metaKey' | 'shiftKey' | 'repeat' | 'defaultPrevented' | 'isComposing'>

export function atajoActividad(evento: EventoAtajo) {
  if (evento.defaultPrevented || evento.isComposing || evento.altKey || evento.ctrlKey || evento.metaKey || evento.shiftKey || evento.repeat) return null
  switch (evento.key) {
    case 'ArrowLeft': return 'anterior'
    case 'ArrowRight': return 'siguiente'
    case '1':
    case '2':
    case '3':
    case '4': return Number(evento.key)
    default: return null
  }
}

export function moverActividad(progreso: Progreso, direccion: -1 | 1) {
  const { indice, respuestas } = progreso
  if (direccion === 1 && respuestas[ACTIVIDADES[indice].id] === undefined) return indice
  return Math.min(ACTIVIDADES.length - 1, Math.max(0, indice + direccion))
}

export function leerProgreso(valor: string | null): Progreso {
  const respuestas: Respuestas = {}
  let indice = 0
  try {
    const guardado = JSON.parse(valor ?? 'null')
    for (const { id } of ACTIVIDADES) {
      const respuesta = guardado?.respuestas?.[id]
      if (Number.isInteger(respuesta) && respuesta >= 1 && respuesta <= 4) respuestas[id] = respuesta
    }
    const primeraPendiente = ACTIVIDADES.findIndex(({ id }) => respuestas[id] === undefined)
    const limite = primeraPendiente === -1 ? ACTIVIDADES.length - 1 : primeraPendiente
    indice = Number.isInteger(guardado?.indice) ? Math.max(0, Math.min(guardado.indice, limite)) : limite
  } catch {
    // Si el dato quedó dañado, se puede empezar de nuevo.
  }
  return { respuestas, indice }
}

export function claveProgreso(codigo: string, anio: string) {
  return `brujula:actividades:v1:${codigo}:${anio}`
}

export function recuperarProgreso(clave: string): Progreso {
  try {
    return leerProgreso(sessionStorage.getItem(clave))
  } catch {
    return leerProgreso(null)
  }
}

export function guardarProgreso(clave: string, progreso: Progreso | null) {
  try {
    if (progreso) sessionStorage.setItem(clave, JSON.stringify(progreso))
    else sessionStorage.removeItem(clave)
  } catch {
    // La actividad también funciona cuando el navegador bloquea el almacenamiento.
  }
}
