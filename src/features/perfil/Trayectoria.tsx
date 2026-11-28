import { DIMENSIONES, ORDEN_DIMENSIONES, type Dimension } from '../cuestionario/items'

export type EvaluacionResumen = {
  id: string
  anio_lectivo: string
  curso: string
  codigo_riasec: string
  puntajes: Record<Dimension, number>
}

/** Tabla de intereses RIASEC por año: muestra cómo cambian, no una etiqueta fija. */
export function Trayectoria({ evaluaciones }: { evaluaciones: EvaluacionResumen[] }) {
  if (evaluaciones.length === 0) return <p className="text-sm text-tinta-2">Aún no hay evaluaciones registradas.</p>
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
