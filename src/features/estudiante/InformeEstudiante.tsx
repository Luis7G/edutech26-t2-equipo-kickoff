import { Cargando } from '../../components/ui'
import type { ContenidoInforme } from '../../types/informe'

export function InformeEstudiante({ informe, cargando, error }: { informe: ContenidoInforme | null; cargando: boolean; error: boolean }) {
  const tarjeta = 'rounded-(--radius-tarjeta) border border-linea p-5 shadow-(--shadow-suave) sm:p-7'
  const subtitulo = 'text-lg font-extrabold tracking-tight'

  return (
    <div className="space-y-5">
      <h1 className="text-3xl font-extrabold tracking-tight lg:text-5xl">Tu informe de orientación</h1>
      {cargando ? <Cargando texto="Cargando tu informe…" /> : error && !informe ? (
        <div className={`${tarjeta} bg-superficie`} role="alert">No pudimos consultar tu informe. Volveremos a intentarlo en unos segundos.</div>
      ) : informe ? (
        <div className="grid gap-4 lg:grid-cols-2">
          <section className={`${tarjeta} bg-marca-suave lg:col-span-2`}>
            <h2 className={subtitulo}>Resumen</h2>
            <p className="mt-2 max-w-prose text-tinta-2">{informe.resumen || 'Tu informe ya está disponible. Podrás conversar sobre él en tu sesión.'}</p>
          </section>
          {informe.fortalezas.length > 0 && (
            <section className={`${tarjeta} bg-superficie`}>
              <h2 className={subtitulo}>Fortalezas</h2>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-tinta-2 marker:text-marca">
                {informe.fortalezas.map(({ texto }, i) => <li key={i}>{texto}</li>)}
              </ul>
            </section>
          )}
          {informe.areas_para_explorar.length > 0 && (
            <section className={`${tarjeta} bg-superficie`}>
              <h2 className={subtitulo}>Áreas para explorar</h2>
              <ul className="mt-3 divide-y divide-linea">
                {informe.areas_para_explorar.map(({ area, por_que }, i) => (
                  <li key={i} className="py-2 first:pt-0">
                    <p className="font-bold">{area}</p>
                    <p className="mt-1 text-sm text-tinta-2">{por_que}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {informe.preguntas_sesion.length > 0 && (
            <section className={`${tarjeta} bg-superficie lg:col-span-2`}>
              <h2 className={subtitulo}>Preguntas para pensar antes de tu sesión</h2>
              <ul className="mt-3 list-disc space-y-2 pl-5 text-tinta-2 marker:text-marca">
                {informe.preguntas_sesion.map((pregunta, i) => <li key={i}>{pregunta}</li>)}
              </ul>
            </section>
          )}
        </div>
      ) : (
        <section className={`${tarjeta} bg-superficie py-12 text-center sm:py-16`}>
          <span aria-hidden className="mx-auto mb-4 grid size-14 place-items-center rounded-2xl bg-marca-suave text-2xl">💬</span>
          <h2 className={subtitulo}>Tu informe aún no está disponible</h2>
          <p className="mx-auto mt-2 max-w-md text-tinta-2">Tu consejera del DECE revisará tus resultados y te citará a una sesión individual.</p>
        </section>
      )}
    </div>
  )
}
