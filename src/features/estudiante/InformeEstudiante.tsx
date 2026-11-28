import { Cargando } from '../../components/ui'
import type { ContenidoInforme } from '../../types/informe'
import { prepararMensajeConsejeria } from './mensajeConsejeria'

export function InformeEstudiante({ informe, cargando, error }: { informe: ContenidoInforme | null; cargando: boolean; error: boolean }) {
  const mensaje = informe && prepararMensajeConsejeria(informe)
  const tarjeta = 'rounded-(--radius-tarjeta) border border-linea p-5 sm:p-7'

  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-extrabold tracking-tight text-balance lg:text-5xl">Mensaje de tu consejería</h1>
      {cargando ? <Cargando texto="Cargando tu mensaje…" /> : error && !mensaje ? (
        <p className={`${tarjeta} bg-superficie`} role="alert">No pudimos consultar tu mensaje. Volveremos a intentarlo en unos segundos.</p>
      ) : mensaje ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <section className={`${tarjeta} flex items-start gap-4 bg-marca-suave lg:col-span-2`} aria-label="Resumen">
            <span aria-hidden className="grid size-11 shrink-0 place-items-center rounded-xl bg-superficie text-xl">💬</span>
            <p className="self-center text-base leading-relaxed text-tinta lg:text-lg">{mensaje.resumen}</p>
          </section>
          {mensaje.fortalezas.length > 0 && (
            <section className={`${tarjeta} bg-superficie`}>
              <h2 className="flex items-center gap-2 text-lg font-extrabold tracking-tight"><span aria-hidden>✨</span> Tus fortalezas</h2>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-tinta-2 marker:text-marca">
                {mensaje.fortalezas.map((fortaleza) => <li key={fortaleza}>{fortaleza}</li>)}
              </ul>
            </section>
          )}
          {mensaje.areas.length > 0 && (
            <section className={`${tarjeta} bg-superficie`}>
              <h2 className="flex items-center gap-2 text-lg font-extrabold tracking-tight"><span aria-hidden>🧭</span> Áreas para explorar</h2>
              <ul className="mt-3 divide-y divide-linea">
                {mensaje.areas.map(({ area, motivo }, i) => (
                  <li key={i} className="py-2 first:pt-0">
                    <p className="font-bold">{area}</p>
                    {motivo && <p className="mt-1 text-sm text-tinta-2">{motivo}</p>}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      ) : (
        <section className={`${tarjeta} bg-superficie py-10 text-center sm:py-14`}>
          <span aria-hidden className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl bg-marca-suave text-2xl">💬</span>
          <h2 className="text-lg font-extrabold tracking-tight">Tu mensaje aún no está disponible</h2>
          <p className="mx-auto mt-2 max-w-5xl text-tinta-2">Tu consejera revisará tus resultados antes de enviarte un mensaje.</p>
        </section>
      )}
      {!cargando && (!error || mensaje) && (
        <p className="flex items-start gap-2 px-1 text-sm font-semibold text-tinta-2">
          <span aria-hidden>🤝</span> Tu consejera conversará contigo en una sesión individual.
        </p>
      )}
    </div>
  )
}
