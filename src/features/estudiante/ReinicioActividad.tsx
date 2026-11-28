import { useId, useRef, useState } from 'react'
import { Boton } from '../../components/ui'

export function ReinicioActividad({ guardada, onReiniciar }: { guardada: boolean; onReiniciar: () => Promise<void> }) {
  const dialogo = useRef<HTMLDialogElement>(null)
  const cancelar = useRef<HTMLButtonElement>(null)
  const ocupado = useRef(false)
  const [reiniciando, setReiniciando] = useState(false)
  const [error, setError] = useState('')
  const idTitulo = useId()
  const idDescripcion = useId()

  function abrir() {
    setError('')
    dialogo.current?.showModal()
    cancelar.current?.focus()
  }

  async function confirmar() {
    if (ocupado.current) return
    ocupado.current = true
    setReiniciando(true)
    setError('')
    try {
      await onReiniciar()
      dialogo.current?.close()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No pudimos reiniciar la actividad. Intenta de nuevo.')
    } finally {
      ocupado.current = false
      setReiniciando(false)
    }
  }

  return (
    <>
      <button type="button" aria-haspopup="dialog" onClick={abrir}
        className="min-h-11 cursor-pointer rounded-xl border border-linea bg-superficie px-3 text-xs font-semibold text-tinta-2 hover:border-marca hover:text-marca-oscuro">
        Reiniciar actividad
      </button>
      <dialog ref={dialogo} aria-labelledby={idTitulo} aria-describedby={idDescripcion}
        className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-(--radius-tarjeta) border border-linea bg-superficie p-5 text-tinta shadow-(--shadow-elevada) backdrop:bg-noche/45 sm:p-7"
        onCancel={(evento) => { if (ocupado.current) evento.preventDefault() }}>
        <h2 id={idTitulo} className="text-xl font-extrabold tracking-tight">¿Reiniciar la actividad?</h2>
        <p id={idDescripcion} className="mt-2 text-sm leading-relaxed text-tinta-2">
          {guardada
            ? 'Se borrarán tus respuestas, resultados y el mensaje asociado a esta actividad del año actual. Podrás responder de nuevo desde la primera pregunta.'
            : 'Se borrarán las respuestas que llevas en esta actividad y volverás a la primera pregunta.'}
        </p>
        {error && <p role="alert" className="mt-3 text-sm font-semibold text-alerta">{error}</p>}
        <div className="mt-5 flex flex-wrap justify-end gap-3">
          <button ref={cancelar} type="button" disabled={reiniciando} onClick={() => dialogo.current?.close()}
            className="min-h-11 cursor-pointer rounded-full border border-linea bg-superficie px-5 text-sm font-semibold hover:bg-hundido disabled:cursor-not-allowed disabled:opacity-60">
            Cancelar
          </button>
          <Boton type="button" tamano="lg" onClick={confirmar} disabled={reiniciando}>
            {reiniciando ? 'Reiniciando…' : 'Sí, reiniciar'}
          </Boton>
        </div>
      </dialog>
    </>
  )
}
