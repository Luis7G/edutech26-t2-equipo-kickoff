import { COLOR_DIMENSION } from '../cuestionario/colores'
import { DIMENSIONES, ORDEN_DIMENSIONES, type Dimension } from '../cuestionario/items'

export type EvaluacionResumen = {
  id: string
  anio_lectivo: string
  curso: string
  codigo_riasec: string
  puntajes: Record<Dimension, number>
}

export function Trayectoria({ evaluaciones, grafico = false }: { evaluaciones: EvaluacionResumen[]; grafico?: boolean }) {
  if (evaluaciones.length === 0) return <p className="text-sm text-tinta-2">Aún no hay evaluaciones registradas.</p>
  if (grafico) {
    return (
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {ORDEN_DIMENSIONES.map((d) => (
          <figure key={d} className="rounded-2xl border border-linea bg-fondo p-4">
            <figcaption className="mb-3 flex items-center gap-2 text-sm font-bold">
              <span aria-hidden className="size-2.5 rounded-full" style={{ background: COLOR_DIMENSION[d] }} />
              {DIMENSIONES[d].nombre}
            </figcaption>
            <ul className="space-y-3">
              {evaluaciones.map((e) => {
                const valor = e.puntajes[d]
                return (
                  <li key={e.id}>
                    <div className="mb-1 flex items-baseline justify-between gap-2 text-xs text-tinta-2">
                      <span>{e.curso} <span aria-hidden>·</span> {e.anio_lectivo}</span>
                      <span className="font-bold tabular-nums">{valor ?? '—'}{valor !== undefined && <span className="sr-only"> de 100</span>}</span>
                    </div>
                    <div aria-hidden className="h-2 rounded-full bg-linea">
                      <div className="h-full rounded-full" style={{ width: `${valor ?? 0}%`, background: COLOR_DIMENSION[d] }} />
                    </div>
                  </li>
                )
              })}
            </ul>
          </figure>
        ))}
      </div>
    )
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-md border-separate border-spacing-1 text-sm">
        <thead>
          <tr>
            <th className="text-left font-normal text-tinta-3">Interés</th>
            {evaluaciones.map((e) => (
              <th key={e.id} className="px-1 text-center font-medium text-tinta">
                {e.curso}
                <span className="block text-xs font-normal text-tinta-3">{e.anio_lectivo} · {e.codigo_riasec}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {ORDEN_DIMENSIONES.map((d) => (
            <tr key={d}>
              <th scope="row" className="pr-2 text-left font-normal text-tinta-2">{DIMENSIONES[d].nombre}</th>
              {evaluaciones.map((e) => {
                const v = e.puntajes[d] ?? 0
                const top = e.codigo_riasec.includes(d)
                return (
                  <td key={e.id} className="rounded-lg text-center tabular-nums" style={{ background: `color-mix(in srgb, var(--color-acento) ${Math.round(v * 0.55)}%, white)` }}>
                    <span className={`block py-1.5 ${top ? 'font-semibold' : ''}`}>{v}</span>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
