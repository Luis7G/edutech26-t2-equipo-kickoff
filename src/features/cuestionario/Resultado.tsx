import { Barra, Etiqueta, Tarjeta, Titulo } from '../../components/ui'
import { DIMENSIONES, ESCALA, ITEMS, ORDEN_DIMENSIONES, type Dimension } from './items'
import { calcularPuntaje, type Respuestas } from './puntaje'

export function Resultado({ puntajes, codigo, respuestas }: { puntajes: Record<Dimension, number>; codigo: string; respuestas?: Respuestas }) {
  const ordenadas = [...ORDEN_DIMENSIONES].sort((a, b) => puntajes[b] - puntajes[a])
  let hayEmpate = false
  try { hayEmpate = respuestas ? calcularPuntaje(respuestas).hayEmpate : false } catch { hayEmpate = false }
  return (
    <Tarjeta className="space-y-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <Titulo>Tus áreas para explorar</Titulo>
        <Etiqueta tono="acento">Código {codigo}</Etiqueta>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        {codigo.split('').map((d, i) => (
          <div key={d} className="rounded-xl bg-acento-suave p-4">
            <p className="text-xs font-medium text-acento-oscuro">{i + 1}.º · {puntajes[d as Dimension]} / 100</p>
            <p className="mt-1 font-semibold">{DIMENSIONES[d as Dimension].nombre}</p>
            <p className="mt-1 text-sm text-tinta-2">{DIMENSIONES[d as Dimension].descripcion}</p>
          </div>
        ))}
      </div>
      {hayEmpate && (
        <p className="rounded-xl bg-fondo p-3 text-sm text-tinta-2">
          Algunos de tus intereses obtuvieron el mismo puntaje. En ese caso el orden del código sigue el orden fijo R, I, A, S, E, C: tómalo como un empate, no como una preferencia.
        </p>
      )}
      <div className="space-y-2">
        {ordenadas.map((d) => <Barra key={d} etiqueta={DIMENSIONES[d].nombre} valor={puntajes[d]} destacada={codigo.includes(d)} />)}
      </div>
      {respuestas && (
        <details className="rounded-xl bg-fondo p-4 text-sm">
          <summary className="cursor-pointer font-medium">¿Cómo se calculó?</summary>
          <p className="mt-2 text-tinta-2">Cada interés suma tus 6 respuestas (de 1 a 4) y se lleva a una escala de 0 a 100. No interviene la IA.</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {ORDEN_DIMENSIONES.map((d) => (
              <div key={d}>
                <p className="font-medium">{DIMENSIONES[d].nombre} · {puntajes[d]}</p>
                <ul className="mt-1 space-y-0.5 text-tinta-2">
                  {ITEMS.filter((i) => i.dimension === d).map((i) => (
                    <li key={i.id} className="flex justify-between gap-2"><span className="truncate">{i.texto}</span><span className="shrink-0 tabular-nums">{ESCALA[(respuestas[i.id] ?? 1) - 1].etiqueta}</span></li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </details>
      )}
    </Tarjeta>
  )
}
