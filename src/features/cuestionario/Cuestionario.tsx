import { useMemo, useState } from 'react'
import { Boton, Tarjeta, Titulo } from '../../components/ui'
import { ESCALA, ITEMS, type Item } from './items'
import { calcularPuntaje, faltantes, type Puntaje, type Respuestas } from './puntaje'

// Intercala las dimensiones (R1, I1, A1, …) para que el estudiante no vea bloques por tema.
const ORDEN: Item[] = [...ITEMS].sort((a, b) => Number(a.id.slice(1)) - Number(b.id.slice(1)))

export function Cuestionario({ onEnviar }: { onEnviar: (respuestas: Respuestas, puntaje: Puntaje) => Promise<void> }) {
  const [respuestas, setRespuestas] = useState<Respuestas>({})
  const [intentoEnvio, setIntentoEnvio] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const pendientes = useMemo(() => faltantes(respuestas), [respuestas])
  const avance = Math.round(((ITEMS.length - pendientes.length) / ITEMS.length) * 100)

  async function enviar() {
    setIntentoEnvio(true)
    if (pendientes.length > 0) {
      document.getElementById(`item-${pendientes[0]}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
      return
    }
    setEnviando(true)
    setError(null)
    try {
      await onEnviar(respuestas, calcularPuntaje(respuestas))
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar. Intenta de nuevo.')
      setEnviando(false)
    }
  }

  function autocompletar() {
    setRespuestas(Object.fromEntries(ITEMS.map((i) => [i.id, i.dimension === 'I' ? 4 : i.dimension === 'R' ? 4 : i.dimension === 'S' ? 3 : 2])))
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <Titulo nivel={1}>¿Qué te gusta hacer?</Titulo>
        <p className="text-tinta-2 text-pretty">
          No hay respuestas buenas ni malas. Marca cuánto te gusta cada actividad. El resultado muestra áreas para explorar, no un destino.
        </p>
      </div>

      <div className="sticky top-14 z-10 -mx-4 bg-fondo/90 px-4 py-3 backdrop-blur sm:mx-0 sm:rounded-xl sm:px-0">
        <div className="flex items-center justify-between text-sm">
          <span className="text-tinta-2">{ITEMS.length - pendientes.length} de {ITEMS.length} respondidas</span>
          <button type="button" className="text-xs text-tinta-3 underline-offset-2 hover:underline" onClick={autocompletar}>Autocompletar (solo demo)</button>
        </div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-linea"><div className="h-full rounded-full bg-acento transition-[width] duration-300" style={{ width: `${avance}%` }} /></div>
      </div>

      <ol className="space-y-3">
        {ORDEN.map((item, n) => {
          const falta = intentoEnvio && respuestas[item.id] === undefined
          return (
            <li key={item.id} id={`item-${item.id}`}>
              <Tarjeta className={`p-4 sm:p-5 ${falta ? 'ring-2 ring-alerta' : ''}`}>
                <fieldset>
                  <legend className="mb-3 text-[15px] text-tinta"><span className="mr-2 tabular-nums text-tinta-3">{n + 1}.</span>{item.texto}</legend>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {ESCALA.map((op) => {
                      const activo = respuestas[item.id] === op.valor
                      return (
                        <label key={op.valor} className={`cursor-pointer rounded-xl px-3 py-2 text-center text-sm ring-1 transition-colors ${activo ? 'bg-acento text-white ring-acento' : 'bg-fondo text-tinta-2 ring-linea hover:ring-tinta-3'}`}>
                          <input type="radio" className="sr-only" name={item.id} value={op.valor} checked={activo} onChange={() => setRespuestas((r) => ({ ...r, [item.id]: op.valor }))} />
                          {op.etiqueta}
                        </label>
                      )
                    })}
                  </div>
                  {falta && <p className="mt-2 text-xs text-alerta">Falta responder esta actividad.</p>}
                </fieldset>
              </Tarjeta>
            </li>
          )
        })}
      </ol>

      <div className="flex flex-col items-end gap-2">
        {intentoEnvio && pendientes.length > 0 && <p className="text-sm text-alerta" role="alert">Faltan {pendientes.length} actividades por responder.</p>}
        {error && <p className="text-sm text-alerta" role="alert">{error}</p>}
        <Boton onClick={enviar} disabled={enviando}>{enviando ? 'Guardando…' : 'Ver mis resultados'}</Boton>
      </div>
    </div>
  )
}
