import { motion, useReducedMotion } from 'motion/react'
import { useId, useState, type CSSProperties } from 'react'
import { COLOR_DIMENSION, EMOJI_DIMENSION } from './colores'
import { DIMENSIONES, ESCALA, ITEMS, ORDEN_DIMENSIONES, type Dimension } from './items'
import type { Respuestas } from './puntaje'
import { CENTRO_RADAR, poligonoRadar, puntoRadar } from './radar'
import { VideoCarrera } from './VideoCarrera'

const EJEMPLOS: Record<Dimension, string[]> = {
  R: ['Mecánica automotriz', 'Agroecología', 'Electricidad', 'Carpintería', 'Tecnología en producción pecuaria'],
  I: ['Biología', 'Desarrollo de software', 'Ingeniería ambiental', 'Estadística', 'Tecnología en laboratorio clínico'],
  A: ['Diseño gráfico', 'Producción audiovisual', 'Artes escénicas', 'Ilustración', 'Diseño de modas'],
  S: ['Educación inicial', 'Trabajo social', 'Enfermería', 'Pedagogía de la actividad física', 'Mediación comunitaria'],
  E: ['Administración de empresas', 'Marketing', 'Gestión turística', 'Comercio exterior', 'Gestión de eventos'],
  C: ['Contabilidad', 'Gestión documental', 'Logística', 'Asistencia administrativa', 'Gestión de inventarios'],
}

function Radar({ puntajes }: { puntajes: Record<Dimension, number> }) {
  const id = useId()
  const reducir = useReducedMotion()

  return (
    <svg className="mx-auto w-full max-w-88" viewBox="0 0 300 300" role="img" aria-labelledby={id}>
      <title id={id}>Hexágono de tus seis intereses</title>
      {[100, 75, 50, 25].map((nivel) => (
        <polygon key={nivel} points={poligonoRadar(nivel)} fill={nivel === 100 ? 'var(--color-fondo)' : 'none'} stroke="var(--color-linea)" />
      ))}
      {ORDEN_DIMENSIONES.map((d, i) => {
        const eje = puntoRadar(i, 100)
        const letra = puntoRadar(i, 100, 133)
        return (
          <g key={d}>
            <line x1={CENTRO_RADAR} y1={CENTRO_RADAR} x2={eje.x} y2={eje.y} stroke={COLOR_DIMENSION[d]} strokeWidth="2" opacity="0.75" />
            <circle cx={letra.x} cy={letra.y} r="12" fill={COLOR_DIMENSION[d]} fillOpacity="0.16" />
            <text x={letra.x} y={letra.y} textAnchor="middle" dominantBaseline="central" fill="var(--color-tinta)" fontSize="13" fontWeight="800">{d}</text>
          </g>
        )
      })}
      <motion.g className="motion-reduce:transform-none! motion-reduce:opacity-100!" style={{ transformOrigin: '150px 150px' }} initial={reducir ? false : { scale: 0.15, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }} transition={{ duration: reducir ? 0 : 0.65, ease: [0.22, 1, 0.36, 1] }}>
        <polygon points={poligonoRadar(puntajes)} fill="var(--color-marca)" fillOpacity="0.25" stroke="var(--color-marca-oscuro)" strokeWidth="2.5" strokeLinejoin="round" />
        {ORDEN_DIMENSIONES.map((d, i) => {
          const punto = puntoRadar(i, puntajes[d])
          return <circle key={d} cx={punto.x} cy={punto.y} r={4.5} fill={COLOR_DIMENSION[d]} stroke="white" strokeWidth="1.5" />
        })}
      </motion.g>
    </svg>
  )
}

export function Resultado({ puntajes, codigo, respuestas }: { puntajes: Record<Dimension, number>; codigo: string; respuestas?: Respuestas }) {
  const principales = ORDEN_DIMENSIONES.filter((d) => codigo.includes(d)).sort((a, b) => codigo.indexOf(a) - codigo.indexOf(b))
  const tituloCaminos = useId()
  const [video, setVideo] = useState<string | null>(null)

  return (
    <>
      <section className="rounded-(--radius-tarjeta) border border-linea bg-superficie p-5 shadow-(--shadow-suave) sm:p-8" aria-label="Mapa de intereses">
        <div className="grid items-center gap-4 md:grid-cols-[1fr_1fr] md:gap-8">
          <figure><Radar puntajes={puntajes} /></figure>
          <div>
            <h2 className="text-xl font-extrabold tracking-tight">Tu mapa de intereses</h2>
            <p className="mt-2 text-sm text-tinta-2">RIASEC es un modelo que agrupa las actividades en seis tipos de interés, uno por cada letra.</p>
            <p className="mt-3 text-sm text-tinta-2">El mapa muestra cuánto te gustaron las actividades de cada grupo, de 0 a 100.</p>
            <dl className="mt-4 divide-y divide-linea">
              {ORDEN_DIMENSIONES.map((d) => (
                <div key={d} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <dt className="flex items-center gap-2 font-semibold"><span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ background: COLOR_DIMENSION[d] }} />{d} · {DIMENSIONES[d].nombre}</dt>
                  <dd className="font-bold tabular-nums">{puntajes[d]}<span className="ml-1 font-normal text-tinta-2">/ 100</span></dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <section aria-labelledby={tituloCaminos}>
        <h2 id={tituloCaminos} className="text-2xl font-extrabold tracking-tight">Caminos que podrías explorar</h2>
        <p className="mt-2 text-sm text-tinta-2">
          Estos son tus 3 intereses principales. Encuentra carreras y oficios que tienen que ver con lo que te gusta hacer.
        </p>
        <div className="mt-5 grid gap-4 lg:grid-cols-3">
          {principales.map((d) => (
            <article key={d} style={{ '--tono-interes': COLOR_DIMENSION[d] } as CSSProperties}
              className="rounded-(--radius-tarjeta) border border-linea border-t-[0.25rem] border-t-(--tono-interes) bg-[color-mix(in_srgb,var(--tono-interes)_9%,white)] p-5 sm:p-6">
              <div className="flex items-center justify-between gap-2">
                <span aria-hidden className="grid size-12 place-items-center rounded-2xl bg-superficie text-2xl">{EMOJI_DIMENSION[d]}</span>
                <span className="rounded-full bg-superficie px-3 py-1.5 text-xs font-bold tabular-nums">{puntajes[d]} / 100</span>
              </div>
              <h3 className="mt-4 text-xl font-extrabold tracking-tight">{DIMENSIONES[d].nombre}</h3>
              <p className="mt-2 text-sm text-tinta-2">{DIMENSIONES[d].descripcion}</p>
              <ul className="mt-5 flex flex-wrap gap-1.5" aria-label="Ejemplos de carreras y oficios">
                {EJEMPLOS[d].map((ejemplo) => (
                  <li key={ejemplo} className="inline-flex items-center gap-1 rounded-full bg-superficie py-1 pr-1 pl-2.5 text-xs font-semibold">
                    {ejemplo}
                    <button type="button" onClick={() => setVideo(ejemplo)} aria-label={`Reproducir video: ${ejemplo}`} title="Ver video"
                      className="grid size-6 cursor-pointer place-items-center rounded-full bg-marca text-white transition-colors hover:bg-marca-oscuro">
                      <svg viewBox="0 0 24 24" className="size-3" fill="currentColor" aria-hidden><path d="M8 5v14l11-7z" /></svg>
                    </button>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      <details className="rounded-(--radius-tarjeta) border border-linea bg-superficie px-5 text-sm sm:px-8">
        <summary className="min-h-12 cursor-pointer py-3.5 font-bold">¿Cómo calculamos tus puntajes?</summary>
        <p className="mb-4 text-tinta-2">Sumamos tus seis respuestas (de 1 a 4) por cada tipo de interés y convertimos la suma en un puntaje de 0 a 100 con una fórmula fija.</p>
        {respuestas && (
          <div className="grid gap-5 pb-5 xl:grid-cols-2">
            {ORDEN_DIMENSIONES.map((d) => (
              <div key={d} className="rounded-xl bg-fondo p-4">
                <h3 className="font-bold">{DIMENSIONES[d].nombre} · {puntajes[d]}</h3>
                <ul className="mt-2 divide-y divide-linea text-tinta-2">
                  {ITEMS.filter((i) => i.dimension === d).map((i) => (
                    <li key={i.id} className="py-2">
                      <span className="block">{i.texto}</span>
                      <span className="text-xs font-semibold text-marca-oscuro">{ESCALA[respuestas[i.id] - 1]?.etiqueta ?? 'Sin respuesta registrada'}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </details>
      <VideoCarrera key={video ?? 'cerrado'} carrera={video} onCambiar={setVideo} onCerrar={() => setVideo(null)} />
    </>
  )
}
