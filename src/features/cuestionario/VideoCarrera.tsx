import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useRef, useState, type ReactNode } from 'react'

// Video corto en motion graphics sobre una carrera. Por ahora solo existe el de Mecánica automotriz;
// las demás carreras muestran que su video está en preparación.

export const CARRERA_CON_VIDEO = 'Mecánica automotriz'

const DURACION_ESCENA = 6000
const SALIDA = [0.23, 1, 0.32, 1] as const

type Escena = { titulo: string; contenido: (reducir: boolean) => ReactNode }

function Engranaje({ tamano, dientes, sentido, reducir, className = '' }: { tamano: number; dientes: number; sentido: 1 | -1; reducir: boolean; className?: string }) {
  const r = 40
  const puntos = Array.from({ length: dientes * 2 }, (_, i) => {
    const angulo = (Math.PI * i) / dientes
    const radio = i % 2 === 0 ? r + 8 : r
    return `${50 + radio * Math.cos(angulo)},${50 + radio * Math.sin(angulo)}`
  }).join(' ')
  return (
    <motion.svg viewBox="0 0 100 100" width={tamano} height={tamano} className={className} aria-hidden
      animate={reducir ? undefined : { transform: `rotate(${360 * sentido}deg)` }}
      transition={{ duration: 8, ease: 'linear', repeat: Infinity }}>
      <polygon points={puntos} fill="currentColor" />
      <circle cx="50" cy="50" r="14" fill="#0f3d3a" />
    </motion.svg>
  )
}

function Entra({ children, retraso = 0, reducir, className = '' }: { children: ReactNode; retraso?: number; reducir: boolean; className?: string }) {
  return (
    <motion.div className={className}
      initial={{ opacity: 0, transform: reducir ? 'none' : 'translateY(18px) scale(0.97)' }}
      animate={{ opacity: 1, transform: 'translateY(0px) scale(1)' }}
      transition={{ duration: 0.6, delay: retraso, ease: SALIDA }}>
      {children}
    </motion.div>
  )
}

function Lista({ items, reducir }: { items: { titulo: string; texto: string }[]; reducir: boolean }) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {items.map((item, i) => (
        <Entra key={item.titulo} retraso={0.35 + i * 0.6} reducir={reducir}
          className="rounded-2xl bg-white/10 p-4 text-left ring-1 ring-white/15">
          <p className="text-lg font-extrabold text-[#ffd166] sm:text-xl">{item.titulo}</p>
          <p className="mt-1 text-sm text-white/85 sm:text-base">{item.texto}</p>
        </Entra>
      ))}
    </div>
  )
}

const ESCENAS: Escena[] = [
  {
    titulo: 'Mecánica automotriz',
    contenido: (reducir) => (
      <div className="grid place-items-center gap-6 text-center">
        <div className="relative h-36 w-56 text-[#7fd6c8]">
          <Engranaje tamano={120} dientes={10} sentido={1} reducir={reducir} className="absolute top-0 left-0" />
          <Engranaje tamano={84} dientes={8} sentido={-1} reducir={reducir} className="absolute right-2 bottom-0 text-[#ffd166]" />
        </div>
        <Entra retraso={0.3} reducir={reducir}><p className="text-4xl font-extrabold tracking-tight sm:text-5xl">Mecánica automotriz</p></Entra>
        <Entra retraso={0.9} reducir={reducir}><p className="text-lg text-white/85 sm:text-xl">¿Te gusta descubrir cómo funcionan las máquinas por dentro?</p></Entra>
      </div>
    ),
  },
  {
    titulo: 'Qué hace',
    contenido: (reducir) => (
      <div className="space-y-5">
        <Entra reducir={reducir}><p className="text-3xl font-extrabold sm:text-4xl">¿Qué hace una persona en esta carrera?</p></Entra>
        <Lista reducir={reducir} items={[
          { titulo: 'Diagnostica', texto: 'Usa un escáner para leer las fallas del vehículo.' },
          { titulo: 'Repara', texto: 'Motor, frenos, suspensión y transmisión.' },
          { titulo: 'Mantiene', texto: 'Revisiones que evitan accidentes y daños mayores.' },
          { titulo: 'Electrónica', texto: 'Sensores, baterías y sistemas eléctricos.' },
        ]} />
      </div>
    ),
  },
  {
    titulo: 'Tus intereses',
    contenido: (reducir) => (
      <div className="grid place-items-center gap-6 text-center">
        <Entra reducir={reducir}><p className="text-3xl font-extrabold sm:text-4xl">Combina dos de tus intereses</p></Entra>
        <div className="flex flex-wrap items-center justify-center gap-4">
          <Entra retraso={0.5} reducir={reducir} className="rounded-2xl bg-[#e4572e] px-6 py-4 text-left">
            <p className="text-2xl font-extrabold">Realista</p><p className="text-white/90">Trabajar con las manos y herramientas</p>
          </Entra>
          <Entra retraso={1.1} reducir={reducir}><p className="text-4xl font-extrabold text-[#ffd166]">+</p></Entra>
          <Entra retraso={1.5} reducir={reducir} className="rounded-2xl bg-[#2f6fde] px-6 py-4 text-left">
            <p className="text-2xl font-extrabold">Investigador</p><p className="text-white/90">Resolver problemas y entender causas</p>
          </Entra>
        </div>
        <Entra retraso={2.4} reducir={reducir}><p className="text-lg text-white/85 sm:text-xl">Encontrar una falla es como resolver un misterio.</p></Entra>
      </div>
    ),
  },
  {
    titulo: 'Dónde estudiar',
    contenido: (reducir) => (
      <div className="space-y-5">
        <Entra reducir={reducir}><p className="text-3xl font-extrabold sm:text-4xl">¿Cómo llegar? Tres caminos en Ecuador</p></Entra>
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            ['1', 'Bachillerato Técnico', 'Figura profesional en Electromecánica Automotriz.'],
            ['2', 'Tecnología Superior', 'En institutos técnicos y tecnológicos, unos 2 a 3 años.'],
            ['3', 'Ingeniería Automotriz', 'En universidades, con más diseño y gestión.'],
          ].map(([n, titulo, texto], i) => (
            <Entra key={n} retraso={0.4 + i * 0.7} reducir={reducir} className="rounded-2xl bg-white/10 p-4 ring-1 ring-white/15">
              <span className="grid size-9 place-items-center rounded-full bg-[#ffd166] font-extrabold text-[#0f3d3a]">{n}</span>
              <p className="mt-3 text-lg font-extrabold">{titulo}</p>
              <p className="mt-1 text-sm text-white/85">{texto}</p>
            </Entra>
          ))}
        </div>
      </div>
    ),
  },
  {
    titulo: 'Dónde trabajar',
    contenido: (reducir) => (
      <div className="space-y-5">
        <Entra reducir={reducir}><p className="text-3xl font-extrabold sm:text-4xl">¿Dónde podrías trabajar?</p></Entra>
        <Lista reducir={reducir} items={[
          { titulo: 'Talleres y concesionarias', texto: 'Mantenimiento y reparación de autos.' },
          { titulo: 'Flotas de transporte', texto: 'Buses, camiones y maquinaria.' },
          { titulo: 'Tu propio taller', texto: 'Emprender con un servicio para tu barrio.' },
          { titulo: 'Vehículos eléctricos', texto: 'Una especialidad que está creciendo.' },
        ]} />
      </div>
    ),
  },
  {
    titulo: 'Pruébalo',
    contenido: (reducir) => (
      <div className="grid place-items-center gap-5 text-center">
        <Entra reducir={reducir}><p className="text-3xl font-extrabold sm:text-4xl">Pruébalo antes de decidir</p></Entra>
        <div className="grid gap-2 text-lg sm:text-xl">
          {['Conversa con alguien que trabaje en un taller', 'Observa un cambio de aceite o de llanta', 'Cuéntale a tu consejera del DECE qué te pareció'].map((texto, i) => (
            <Entra key={texto} retraso={0.4 + i * 0.6} reducir={reducir}><p>{texto}</p></Entra>
          ))}
        </div>
      </div>
    ),
  },
]

export const DURACION_VIDEO = ESCENAS.length * DURACION_ESCENA

export function VideoCarrera({ carrera, onCambiar, onCerrar }: { carrera: string | null; onCambiar: (carrera: string) => void; onCerrar: () => void }) {
  const abierto = carrera !== null
  const disponible = carrera === CARRERA_CON_VIDEO
  const dialogo = useRef<HTMLDialogElement>(null)
  const reducir = useReducedMotion() ?? false
  const [transcurrido, setTranscurrido] = useState(0)
  const [reproduciendo, setReproduciendo] = useState(true)

  useEffect(() => {
    const d = dialogo.current
    if (!d) return
    if (abierto && !d.open) d.showModal()
    if (!abierto && d.open) d.close()
  }, [abierto])

  useEffect(() => {
    if (!disponible || !reproduciendo) return
    let anterior = performance.now()
    const id = window.setInterval(() => {
      const ahora = performance.now()
      setTranscurrido((t) => Math.min(DURACION_VIDEO, t + ahora - anterior))
      anterior = ahora
    }, 100)
    return () => window.clearInterval(id)
  }, [disponible, reproduciendo])

  const indice = Math.min(ESCENAS.length - 1, Math.floor(transcurrido / DURACION_ESCENA))
  const terminado = transcurrido >= DURACION_VIDEO
  const escena = ESCENAS[indice]

  function alternar() {
    if (terminado) { setTranscurrido(0); setReproduciendo(true) } else setReproduciendo((r) => !r)
  }

  return (
    <dialog ref={dialogo} onClose={onCerrar} aria-label={`Video: ${carrera ?? ''}`}
      className="m-auto w-[min(64rem,calc(100vw-2rem))] overflow-hidden rounded-3xl bg-[#0f3d3a] p-0 text-white shadow-2xl backdrop:bg-tinta/70">
      <div className="flex items-center justify-between gap-3 px-5 pt-4">
        <p className="text-sm font-bold tracking-wide text-[#7fd6c8] uppercase">Caminos que podrías explorar · {disponible ? escena.titulo : carrera}</p>
        <button type="button" onClick={onCerrar} className="grid size-10 cursor-pointer place-items-center rounded-full bg-white/10 hover:bg-white/20" aria-label="Cerrar video">
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
      </div>
      {disponible ? (<>
      <div className="relative grid min-h-[26rem] place-items-center px-6 py-8 sm:px-12" aria-live="polite">
        <AnimatePresence mode="wait">
          <motion.div key={indice} className="w-full max-w-3xl"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transform: reducir ? 'none' : 'translateY(-10px)' }}
            transition={{ duration: 0.35, ease: SALIDA }}>
            {abierto && escena.contenido(reducir)}
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="flex items-center gap-4 bg-black/20 px-5 py-3">
        <button type="button" onClick={alternar} className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full bg-[#ffd166] text-[#0f3d3a]"
          aria-label={terminado ? 'Ver de nuevo' : reproduciendo ? 'Pausar' : 'Reproducir'}>
          {reproduciendo && !terminado
            ? <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden><path d="M7 5h4v14H7zM13 5h4v14h-4z" /></svg>
            : <svg viewBox="0 0 24 24" className="size-5" fill="currentColor" aria-hidden><path d="M8 5v14l11-7z" /></svg>}
        </button>
        <div className="grid flex-1 grid-cols-6 gap-1.5" role="progressbar" aria-label="Avance del video" aria-valuemin={0} aria-valuemax={ESCENAS.length} aria-valuenow={indice + 1}>
          {ESCENAS.map((e, i) => (
            <button key={e.titulo} type="button" aria-label={`Ir a: ${e.titulo}`} onClick={() => { setTranscurrido(i * DURACION_ESCENA); setReproduciendo(true) }}
              className="h-2 cursor-pointer overflow-hidden rounded-full bg-white/20">
              <span className="block h-full origin-left bg-[#ffd166]"
                style={{ transform: `scaleX(${Math.max(0, Math.min(1, (transcurrido - i * DURACION_ESCENA) / DURACION_ESCENA))})` }} />
            </button>
          ))}
        </div>
        <span className="text-sm tabular-nums text-white/80">{Math.floor(transcurrido / 1000)} / {DURACION_VIDEO / 1000} s</span>
      </div>
      </>) : (
        <div className="grid min-h-[22rem] place-items-center gap-4 px-6 py-10 text-center">
          <p className="text-3xl font-extrabold">{carrera}</p>
          <p className="max-w-lg text-lg text-white/85">Estamos preparando el video de esta carrera. Mientras tanto, mira cómo es el de Mecánica automotriz.</p>
          <button type="button" onClick={() => onCambiar(CARRERA_CON_VIDEO)}
            className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-[#ffd166] px-5 font-bold text-[#0f3d3a]">
            <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden><path d="M8 5v14l11-7z" /></svg>
            Ver Mecánica automotriz
          </button>
        </div>
      )}
    </dialog>
  )
}
