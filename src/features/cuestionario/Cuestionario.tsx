import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useEffectEvent, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { Boton } from '../../components/ui'
import { COLOR_DIMENSION } from './colores'
import { ESCALA, ORDEN_DIMENSIONES } from './items'
import { ACTIVIDADES, atajoActividad, guardarProgreso, moverActividad, recuperarProgreso, type Progreso } from './progreso'
import { calcularPuntaje, type Puntaje, type Respuestas } from './puntaje'

const CARAS = ['🙁', '😐', '🙂', '🤩']
const TOTAL = ACTIVIDADES.length
const HITOS: Record<number, string> = {
  6: '¡Ya tomaste ritmo!',
  12: '¡Ya completaste un tercio!',
  18: '¡Vas por la mitad!',
  24: '¡Ya completaste dos tercios!',
  30: '¡Solo faltan seis!',
}

type Props = {
  clave: string
  reinicio: ReactNode
  onEnviar: (respuestas: Respuestas, puntaje: Puntaje) => Promise<void>
}

export function Cuestionario({ clave, onEnviar, reinicio }: Props) {
  const [progreso, setProgreso] = useState(() => recuperarProgreso(clave))
  const [revisando, setRevisando] = useState(false)
  const [direccion, setDireccion] = useState(1)
  const [hito, setHito] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState('')
  const titulo = useRef<HTMLHeadingElement>(null)
  const bloqueoEnvio = useRef(false)
  const reducir = useReducedMotion()
  const { indice, respuestas } = progreso
  const respondidas = Object.keys(respuestas).length
  const terminado = respondidas === TOTAL && !revisando
  const actividad = ACTIVIDADES[indice]

  useEffect(() => { titulo.current?.focus({ preventScroll: true }) }, [indice, terminado])

  function actualizar(siguiente: Progreso) {
    guardarProgreso(clave, siguiente)
    setProgreso(siguiente)
  }

  function responder(valor: number) {
    const nuevas = { ...respuestas, [actividad.id]: valor }
    const cantidad = Object.keys(nuevas).length
    if (cantidad > respondidas) setHito(HITOS[cantidad] ?? '')
    setDireccion(1)
    setRevisando(cantidad === TOTAL && indice < TOTAL - 1 && revisando)
    actualizar({ respuestas: nuevas, indice: Math.min(indice + 1, TOTAL - 1) })
  }

  function mover(sentido: -1 | 1) {
    if (enviando) return
    if (terminado && sentido === -1) {
      setRevisando(true)
      setDireccion(-1)
      actualizar({ respuestas, indice: TOTAL - 1 })
      return
    }
    if (terminado) return
    if (sentido === 1 && indice === TOTAL - 1 && respondidas === TOTAL) {
      setRevisando(false)
      return
    }
    const siguiente = moverActividad(progreso, sentido)
    if (siguiente === indice) return
    setDireccion(sentido)
    setHito('')
    actualizar({ respuestas, indice: siguiente })
  }

  const atenderAtajo = useEffectEvent((evento: KeyboardEvent) => {
    if (enviando || document.querySelector('dialog[open]')) return
    if (evento.target instanceof HTMLElement &&
      (evento.target.isContentEditable || evento.target.closest('input, textarea, select'))) return

    const atajo = atajoActividad(evento)
    if (atajo === null || (terminado && typeof atajo === 'number')) return
    evento.preventDefault()
    if (typeof atajo === 'number') responder(atajo)
    else mover(atajo === 'anterior' ? -1 : 1)
  })

  useEffect(() => {
    const escuchar = (evento: KeyboardEvent) => atenderAtajo(evento)
    document.addEventListener('keydown', escuchar)
    return () => document.removeEventListener('keydown', escuchar)
  }, [])

  function autocompletar() {
    const nuevas = { ...respuestas }
    for (const { id, dimension } of ACTIVIDADES) {
      nuevas[id] ??= dimension === 'I' || dimension === 'R' ? 4 : dimension === 'S' ? 3 : 2
    }
    setRevisando(false)
    setHito('')
    actualizar({ respuestas: nuevas, indice: TOTAL - 1 })
  }

  async function enviar() {
    if (!terminado || bloqueoEnvio.current) return
    bloqueoEnvio.current = true
    setEnviando(true)
    setError('')
    try {
      await onEnviar(respuestas, calcularPuntaje(respuestas))
      guardarProgreso(clave, null)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No pudimos guardar tus respuestas. Intenta de nuevo.')
    } finally {
      bloqueoEnvio.current = false
      setEnviando(false)
    }
  }

  return (
    <section className="mx-auto w-full max-w-5xl" aria-label="Cuestionario de intereses">
      <div className="mb-5 space-y-3 sm:mb-7">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm">
          <span className="font-bold text-tinta">{terminado ? 'Actividad completa' : `Tramo ${Math.floor(indice / 6) + 1} de 6 · Actividad ${indice + 1} de ${TOTAL}`}</span>
          <span className="text-tinta-2 tabular-nums" role="status">{respondidas} de {TOTAL} respondidas{hito && !terminado && <span className="sr-only">. {hito}</span>}</span>
        </div>
        <div role="progressbar" aria-label="Respuestas completadas" aria-valuenow={respondidas} aria-valuemin={0} aria-valuemax={TOTAL} className="grid grid-cols-6 gap-1.5">
          {ORDEN_DIMENSIONES.map((tramo, n) => (
            <div key={tramo} className="h-2 overflow-hidden rounded-full bg-linea">
              <div className="h-full rounded-full bg-marca transition-[width] duration-300" style={{ width: `${Math.max(0, Math.min(100, (respondidas - n * 6) * 100 / 6))}%` }} />
            </div>
          ))}
        </div>
        <p aria-hidden className="min-h-5 text-sm font-bold text-marca-oscuro">{!terminado && hito}</p>
      </div>

      {terminado ? (
        <div className="relative isolate overflow-hidden rounded-[1.75rem] bg-marca-suave px-5 py-12 text-center ring-1 ring-marca/15 sm:p-16">
          {!reducir && Array.from({ length: 18 }, (_, n) => (
            <motion.span key={n} aria-hidden className="pointer-events-none absolute top-20 left-1/2 -z-10 size-2 rounded-xs motion-reduce:hidden"
              style={{ background: COLOR_DIMENSION[ORDEN_DIMENSIONES[n % 6]] }}
              initial={{ x: 0, y: 0, opacity: 0 }}
              animate={{ x: Math.cos(n * Math.PI / 9) * (70 + n * 5), y: Math.sin(n * Math.PI / 9) * 110, rotate: n * 49, opacity: [0, 1, 0] }}
              transition={{ duration: 0.75, ease: 'easeOut' }} />
          ))}
          <span aria-hidden className="mx-auto mb-5 grid size-16 place-items-center rounded-full bg-marca text-3xl font-bold text-white">✓</span>
          <h1 ref={titulo} tabIndex={-1} className="text-4xl font-extrabold tracking-tight">¡Listo!</h1>
          <p className="mx-auto mt-3 max-w-md text-tinta-2">Completaste las {TOTAL} actividades. Ya puedes descubrir tus intereses principales.</p>
          <Boton type="button" tamano="lg" className="mt-7" onClick={enviar} disabled={enviando}>
            {enviando ? 'Guardando…' : 'Ver mis resultados'}
          </Boton>
          {error && <p className="mt-4 text-sm font-semibold text-alerta" role="alert">{error}</p>}
          <div className="mt-2">
            <Boton type="button" variante="secundario" tamano="lg" onClick={() => mover(-1)} disabled={enviando}>Revisar respuestas</Boton>
          </div>
        </div>
      ) : (
        <>
          <motion.div key={actividad.id}
            initial={reducir ? false : { opacity: 0, x: direccion * 14 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: reducir ? 0 : 0.25, ease: [0.22, 1, 0.36, 1] }}
            style={{ '--tono-actividad': COLOR_DIMENSION[actividad.dimension] } as CSSProperties}
            className="overflow-hidden rounded-[1.75rem] border border-linea bg-superficie shadow-(--shadow-suave) motion-reduce:transform-none! motion-reduce:opacity-100!">
            <div className="bg-[color-mix(in_srgb,var(--tono-actividad)_12%,white)] px-5 py-7 sm:px-10 sm:py-11">
              <p className="mb-3 text-sm font-bold text-tinta-2">¿Cuánto te gusta esta actividad?</p>
              <h1 ref={titulo} tabIndex={-1} className="max-w-3xl text-2xl leading-snug font-extrabold tracking-tight text-balance sm:text-4xl">{actividad.texto}</h1>
            </div>
            <div className="grid grid-cols-2 gap-3 p-4 sm:p-6 lg:grid-cols-4" role="group" aria-label="Elige una respuesta">
              {ESCALA.map(({ valor, etiqueta }, n) => (
                <button key={valor} type="button" aria-pressed={respuestas[actividad.id] === valor} aria-keyshortcuts={String(valor)} onClick={() => responder(valor)}
                  className="relative grid min-h-24 cursor-pointer content-center justify-items-center gap-2 rounded-2xl border border-linea bg-superficie p-2.5 text-center text-sm font-bold transition-colors hover:border-marca hover:bg-marca-suave aria-pressed:border-marca aria-pressed:bg-marca-suave sm:min-h-28">
                  <kbd aria-hidden className="absolute top-2 left-2 hidden min-w-5 rounded-md bg-hundido px-1 text-xs font-bold text-tinta-2 pointer-fine:block">{valor}</kbd>
                  <span aria-hidden className="text-3xl leading-none">{CARAS[n]}</span>
                  {etiqueta}
                </button>
              ))}
            </div>
          </motion.div>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3">
            <Boton type="button" variante="secundario" tamano="lg" onClick={() => mover(-1)} disabled={indice === 0} aria-keyshortcuts="ArrowLeft">
              <svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5m7-7-7 7 7 7" /></svg> Anterior
            </Boton>
            {respuestas[actividad.id] !== undefined && (
              <Boton type="button" variante="secundario" tamano="lg" onClick={() => mover(1)} aria-keyshortcuts="ArrowRight">
                Siguiente <svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14m-7-7 7 7-7 7" /></svg>
              </Boton>
            )}
            <p className="hidden text-xs text-tinta-2 md:block pointer-coarse:hidden">Teclas 1–4 para responder · ← → para navegar</p>
          </div>
        </>
      )}
      {!enviando && (
        <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
          {!terminado && <button type="button" className="min-h-11 cursor-pointer px-2 text-xs font-semibold text-tinta-2 underline underline-offset-4" onClick={autocompletar}>Autocompletar</button>}
          {reinicio}
        </div>
      )}
    </section>
  )
}
