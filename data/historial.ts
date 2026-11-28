// Generador del historial OVP sintético (evaluaciones de años anteriores y observaciones docentes).
// Semilla fija: el mismo dataset produce siempre el mismo historial. Ver data/README.md.
import { ITEMS, ORDEN_DIMENSIONES, type Dimension } from '../src/features/cuestionario/items'
import { calcularPuntaje, type Respuestas } from '../src/features/cuestionario/puntaje'

export const SEMILLA = 20261128
export const ANIO_ACTUAL = '2025-2026'
export const CURSOS = ['8vo EGB', '9no EGB', '10mo EGB', '1ro BGU', '2do BGU', '3ro BGU'] as const

export type EstudianteBase = { codigo: string; curso: string; asistencia_pct: number }

export type EvaluacionSintetica = {
  estudiante_codigo: string
  anio_lectivo: string
  curso: string
  respuestas: Respuestas
  puntajes: Record<Dimension, number>
  codigo_riasec: string
  sintetica: true
}

export type ObservacionSintetica = {
  estudiante_codigo: string
  docente_codigo: string
  fecha: string
  texto: string
}

export function prng(semilla: number) {
  let a = semilla >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function anioAnterior(anio: string, pasos: number): string {
  const inicio = Number(anio.slice(0, 4)) - pasos
  return `${inicio}-${inicio + 1}`
}

const clamp = (v: number) => Math.min(4, Math.max(1, Math.round(v)))

/** Evaluaciones de los cursos anteriores al actual, con intereses que evolucionan año a año. */
export function generarEvaluaciones(estudiantes: EstudianteBase[], semilla = SEMILLA): EvaluacionSintetica[] {
  const azar = prng(semilla)
  const salida: EvaluacionSintetica[] = []
  for (const est of estudiantes) {
    const nivel = CURSOS.indexOf(est.curso as (typeof CURSOS)[number])
    if (nivel <= 0) continue
    const interes = Object.fromEntries(ORDEN_DIMENSIONES.map((d) => [d, 1.5 + azar() * 2])) as Record<Dimension, number>
    for (let n = 0; n < nivel; n++) {
      // Deriva: cada año los intereses cambian un poco.
      for (const d of ORDEN_DIMENSIONES) interes[d] = Math.min(4, Math.max(1, interes[d] + (azar() - 0.5) * 0.8))
      const respuestas: Respuestas = {}
      for (const item of ITEMS) respuestas[item.id] = clamp(interes[item.dimension] + (azar() - 0.5) * 1.4)
      const p = calcularPuntaje(respuestas)
      salida.push({
        estudiante_codigo: est.codigo,
        anio_lectivo: anioAnterior(ANIO_ACTUAL, nivel - n),
        curso: CURSOS[n],
        respuestas,
        puntajes: p.dimensiones,
        codigo_riasec: p.codigo,
        sintetica: true,
      })
    }
  }
  return salida
}

const POSITIVAS: { docente: string; texto: string }[] = [
  { docente: 'DOC-01', texto: 'Resuelve problemas de lógica con estrategias propias y explica su razonamiento.' },
  { docente: 'DOC-03', texto: 'Su ensayo sobre su comunidad mostró una escritura clara y creativa.' },
  { docente: 'DOC-05', texto: 'Propuso y dirigió el experimento de su grupo en la feria de ciencias.' },
  { docente: 'DOC-07', texto: 'Organizó a su grupo para la campaña de reciclaje del curso.' },
  { docente: 'DOC-09', texto: 'Participa con seguridad en las presentaciones orales.' },
  { docente: 'DOC-11', texto: 'Muestra liderazgo y apoya a compañeros con menos experiencia en los deportes.' },
  { docente: 'DOC-13', texto: 'Destacó en el proyecto de música y diseñó el afiche del evento.' },
  { docente: 'DOC-06', texto: 'Cuida los materiales del laboratorio y sigue los procedimientos con precisión.' },
]

const ATENCION: { docente: string; texto: string }[] = [
  { docente: 'DOC-02', texto: 'En las últimas semanas se le nota desmotivación y no entrega las tareas.' },
  { docente: 'DOC-04', texto: 'Se aísla del grupo en los trabajos colaborativos.' },
  { docente: 'DOC-08', texto: 'Comentó que no sabe para qué le sirve estudiar y que piensa dejar el colegio.' },
  { docente: 'DOC-12', texto: 'Llega con frecuencia tarde y se le nota cansancio en clase.' },
]

/** Una o dos observaciones positivas por estudiante; dos de atención si su asistencia es menor al 85 %. */
export function generarObservaciones(estudiantes: EstudianteBase[], semilla = SEMILLA): ObservacionSintetica[] {
  const azar = prng(semilla + 1)
  const fecha = () => `2025-${String(10 + Math.floor(azar() * 3)).padStart(2, '0')}-${String(1 + Math.floor(azar() * 28)).padStart(2, '0')}`
  const salida: ObservacionSintetica[] = []
  for (const est of estudiantes) {
    const cantidad = 1 + Math.floor(azar() * 2)
    for (let i = 0; i < cantidad; i++) {
      const o = POSITIVAS[Math.floor(azar() * POSITIVAS.length)]
      salida.push({ estudiante_codigo: est.codigo, docente_codigo: o.docente, fecha: fecha(), texto: o.texto })
    }
    if (est.asistencia_pct < 85) {
      const inicio = Math.floor(azar() * ATENCION.length)
      for (const o of [ATENCION[inicio], ATENCION[(inicio + 1) % ATENCION.length]]) {
        salida.push({ estudiante_codigo: est.codigo, docente_codigo: o.docente, fecha: fecha(), texto: o.texto })
      }
    }
  }
  return salida
}
