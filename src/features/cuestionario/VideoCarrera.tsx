import { useEffect, useRef } from 'react'

export const CARRERA_CON_VIDEO = 'Mecánica automotriz'
const ARCHIVO = '/videos/mecanica-automotriz'

function Transcripcion() {
  return (
    <details className="mt-3 rounded-xl border border-white/20 bg-black/15 px-4 text-sm">
      <summary className="min-h-11 cursor-pointer py-3 font-semibold">Leer el contenido del video</summary>
      <div className="space-y-3 pb-4 leading-relaxed text-white/90">
        <p>¿Se encendió una luz en el tablero? En mecánica automotriz conectas un escáner, lees las señales y haces pruebas para encontrar la falla. Revisas el motor, los frenos, la electrónica y los sensores. En vehículos híbridos y eléctricos también hay baterías de alto voltaje.</p>
        <p>Esta carrera combina dos intereses. El Realista tiene que ver con usar herramientas y trabajar con las manos. El Investigador te ayuda a hacer pruebas para entender qué falló.</p>
        <p>En Ecuador puedes explorar el Bachillerato Técnico en Electromecánica Automotriz, la Tecnología Superior en Mecánica Automotriz en institutos y la Ingeniería Automotriz en universidades.</p>
        <p>Podrías trabajar en talleres, concesionarios y flotas de buses o camiones, o abrir tu propio taller.</p>
        <p>Visita un taller con un adulto y pregunta cómo encuentran una falla. Cuéntale qué te llamó la atención a tu equipo de consejería estudiantil (DECE).</p>
      </div>
    </details>
  )
}

export function VideoCarrera({ carrera, onCambiar, onCerrar }: { carrera: string | null; onCambiar: (carrera: string) => void; onCerrar: () => void }) {
  const dialogo = useRef<HTMLDialogElement>(null)
  const botonCerrar = useRef<HTMLButtonElement>(null)
  const abierto = carrera !== null

  useEffect(() => {
    const modal = dialogo.current
    if (abierto && !modal?.open) modal?.showModal()
    if (!abierto && modal?.open) modal.close()
  }, [abierto])

  return (
    <dialog ref={dialogo} onClose={onCerrar} aria-label={`Video: ${carrera ?? ''}`}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[min(64rem,calc(100vw-2rem))] overflow-y-auto rounded-3xl bg-[#0f3d3a] p-0 text-white shadow-2xl backdrop:bg-tinta/70">
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 bg-[#0f3d3a] px-4 py-3 sm:px-5">
        <p className="text-sm font-bold text-[#9ce6d7] sm:text-base">{carrera}</p>
        <button ref={botonCerrar} type="button" onClick={() => dialogo.current?.close()} aria-label="Cerrar video"
          className="flex min-h-11 shrink-0 cursor-pointer items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 font-semibold hover:bg-white/20 focus-visible:outline-white">
          <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden><path d="M6 6l12 12M18 6 6 18" /></svg>
          <span className="text-sm">Cerrar</span>
        </button>
      </div>
      {carrera === CARRERA_CON_VIDEO ? (
        <div className="px-4 pb-4 sm:px-5">
          <video controls autoPlay muted playsInline poster={`${ARCHIVO}.jpg`} width={1280} height={720}
            aria-label="Mecánica automotriz" className="block max-h-[68dvh] w-full rounded-xl bg-[#0b2130] object-contain">
            <source src={`${ARCHIVO}.mp4`} type="video/mp4" />
            Tu navegador no puede reproducir este video.
          </video>
          <Transcripcion />
        </div>
      ) : abierto && (
        <div className="grid justify-items-center gap-4 px-6 py-8 text-center sm:py-14">
          <p className="max-w-lg text-base text-white/90 sm:text-lg">Estamos preparando el video de esta carrera. Mientras tanto, mira cómo es el de Mecánica automotriz.</p>
          <button type="button" onClick={() => {
            onCambiar(CARRERA_CON_VIDEO)
            botonCerrar.current?.focus()
          }} className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full bg-[#ffd166] px-5 font-bold text-[#0f3d3a] focus-visible:outline-white">
            <svg viewBox="0 0 24 24" className="size-4" fill="currentColor" aria-hidden><path d="M8 5v14l11-7z" /></svg>
            Ver Mecánica automotriz
          </button>
        </div>
      )}
    </dialog>
  )
}
