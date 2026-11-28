import { Boton } from '../../components/ui'

export function InicioEstudiante({ nombre, curso, completado, respondidas, onActividad, onPerfil }: {
  nombre: string
  curso: string
  completado: boolean
  respondidas: number
  onActividad: () => void
  onPerfil: () => void
}) {
  return (
    <div className="space-y-5">
      <section className="portal-bienvenida relative isolate grid overflow-hidden rounded-[1.75rem] bg-noche text-white shadow-(--shadow-elevada)">
        <img src="/img/escaleras.jpg" alt="" fetchPriority="high" className="portal-bienvenida-foto absolute inset-0 -z-20 h-full w-full object-cover" />
        <div className="portal-bienvenida-sombra absolute inset-0 -z-10" aria-hidden />
        <div className="portal-bienvenida-texto">
          <p className="text-base font-semibold text-marca-suave sm:text-lg">{curso}</p>
          <h1 className="mt-3 text-[clamp(2.5rem,5vw,5rem)] leading-[1.04] font-extrabold tracking-[-0.06em] text-balance">
            {nombre ? `¡Hola, ${nombre}!` : '¡Hola!'}
          </h1>
          <p className="mt-4 max-w-5xl text-base leading-relaxed text-white/90 sm:text-lg">
            {completado
              ? 'Ya tienes tu mapa de intereses. Vuelve a tus resultados y encuentra nuevas ideas para explorar.'
              : 'Descubre qué actividades despiertan tu curiosidad y encuentra ideas de carreras y ocupaciones para explorar.'}
          </p>
          <Boton type="button" variante="claro" tamano="lg" className="mt-7" onClick={completado ? onPerfil : onActividad}>
            {completado ? 'Ver mi perfil' : respondidas ? 'Continuar' : 'Empezar'} <svg aria-hidden viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14m-7-7 7 7-7 7" /></svg>
          </Boton>
          {!completado && <p className="mt-4 text-sm font-semibold text-white/90">{respondidas ? `${respondidas} de 36 actividades respondidas` : 'Unos 5 minutos · 36 actividades'}</p>}
        </div>
      </section>
      {!completado && (
        <section className="flex items-start gap-4 rounded-(--radius-tarjeta) border border-linea bg-superficie p-5 shadow-(--shadow-suave) sm:p-6">
          <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-xl bg-marca-suave text-xl">💡</span>
          <div>
            <h2 className="font-extrabold">Responde a tu ritmo</h2>
            <p className="mt-1 text-sm leading-relaxed text-tinta-2">Marca cuánto te gusta cada actividad. Si haces una pausa, puedes seguir en esta misma pestaña.</p>
          </div>
        </section>
      )}
    </div>
  )
}
