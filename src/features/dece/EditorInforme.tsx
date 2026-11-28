import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { AreaTexto, Boton, Campo, Etiqueta, Tarjeta, Titulo } from '../../components/ui'
import { supabase } from '../../lib/supabase'
import { limpiarParaAprobar, type ContenidoInforme } from '../../types/informe'
import { ESTADO_UI } from './estados'
import type { EstadoInforme } from './ordenCola'
import { describirEvidencia, type FuentesEvidencia } from './evidencias'

type Props = {
  informeId: string
  evaluacionId: string
  actualizadoEn: string
  estado: EstadoInforme
  inicial: ContenidoInforme
  ultimaIndicacion: string | null
  modelo: string | null
  error: string | null
  fuentes: FuentesEvidencia
  onGuardado: () => Promise<void>
}

const FODA = [
  { clave: 'fortalezas', titulo: 'Fortalezas', color: 'border-exito/25 bg-exito-suave' },
  { clave: 'oportunidades', titulo: 'Oportunidades', color: 'border-marca/25 bg-marca-suave' },
  { clave: 'debilidades', titulo: 'Debilidades', color: 'border-aviso/25 bg-aviso-suave' },
  { clave: 'amenazas', titulo: 'Amenazas', color: 'border-alerta/25 bg-alerta-suave' },
] as const
const PESTANAS = [
  { id: 'resumen', texto: 'Resumen y señales' },
  { id: 'fortalezas', texto: 'Fortalezas y áreas' },
  { id: 'foda', texto: 'FODA' },
  // Oculta por ahora: { id: 'sesion', texto: 'Guía para la conversación' },
] as const
type Pestana = (typeof PESTANAS)[number]['id'] | 'sesion'

function Evidencias({ ids, fuentes }: { ids: string[]; fuentes: FuentesEvidencia }) {
  if (ids.length === 0) return <p className="mt-2 text-sm text-tinta-2">Sin evidencias vinculadas.</p>
  return (
    <ul className="mt-2 grid gap-2 md:grid-cols-2">
      {[...new Set(ids)].map((id) => {
        const evidencia = describirEvidencia(id, fuentes)
        return (
          <li key={id} className="rounded-lg border border-linea bg-superficie p-3 text-sm break-words">
            <p className="font-semibold">{evidencia.titulo}</p>
            {evidencia.detalle && <p className="mt-1 text-tinta-2">{evidencia.detalle}</p>}
          </li>
        )
      })}
    </ul>
  )
}

function TarjetaEvidencia({ children, ids, fuentes }: { children: ReactNode; ids: string[]; fuentes: FuentesEvidencia }) {
  return (
    <article className="space-y-4 rounded-xl border border-linea bg-fondo p-4">
      {children}
      {ids.length > 0 && (
        <details className="border-t border-linea pt-3">
          <summary className="w-fit cursor-pointer rounded-lg px-1 py-1 font-semibold text-marca-oscuro">En qué se basa</summary>
          <Evidencias ids={ids} fuentes={fuentes} />
        </details>
      )}
    </article>
  )
}

function Agregar({ texto, onClick }: { texto: string; onClick: () => void }) {
  return (
    <Boton type="button" variante="secundario" onClick={onClick}>
      <svg aria-hidden width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.6">
        <path d="M9 3v12M3 9h12" strokeLinecap="round" />
      </svg>
      {texto}
    </Boton>
  )
}

export function EditorInforme({ informeId, evaluacionId, actualizadoEn, estado, inicial, ultimaIndicacion, modelo, error, fuentes, onGuardado }: Props) {
  const [c, setC] = useState(inicial)
  const [guardado, setGuardado] = useState(inicial)
  const [version, setVersion] = useState(actualizadoEn)
  const [accion, setAccion] = useState<'aprobar' | 'guardar' | 'regenerar' | null>(null)
  const [confirmar, setConfirmar] = useState(false)
  const [indicacion, setIndicacion] = useState('')
  const campoIndicacion = useRef<HTMLTextAreaElement>(null)
  const [aviso, setAviso] = useState<{ error: boolean; texto: string } | null>(null)
  const [pestana, setPestana] = useState<Pestana>('resumen')
  const botonRegenerar = useRef<HTMLButtonElement>(null)
  const aprobado = estado === 'aprobado'
  const ocupado = accion !== null
  const sinGuardar = c !== guardado
  const estadoUi = ESTADO_UI[estado]

  useEffect(() => {
    if (confirmar) campoIndicacion.current?.focus()
  }, [confirmar])

  function cambiar(datos: Partial<ContenidoInforme>) {
    setC((anterior) => ({ ...anterior, ...datos }))
    setAviso(null)
  }

  async function guardar(aprobar: boolean) {
    setAccion(aprobar ? 'aprobar' : 'guardar')
    setAviso(null)
    const contenido = aprobar ? limpiarParaAprobar(c) : c
    const ahora = new Date().toISOString()
    const cambios = { contenido, tiene_senales: contenido.senales.length > 0, actualizado_en: ahora }
    try {
      const { data: usuario, error: errorUsuario } = aprobar ? await supabase.auth.getUser() : { data: null, error: null }
      if (aprobar && (errorUsuario || !usuario?.user)) {
        setAviso({ error: true, texto: 'Vuelve a iniciar sesión para aprobar el informe.' })
        return
      }
      const { data, error } = await supabase.from('informes').update(aprobar
        ? { ...cambios, estado: 'aprobado', aprobado_por: usuario?.user?.id, aprobado_en: ahora }
        : cambios,
      ).eq('id', informeId).eq('estado', estado).eq('actualizado_en', version).select('actualizado_en').maybeSingle()
      if (error) {
        setAviso({ error: true, texto: aprobar ? 'No se pudo aprobar el informe. Intenta de nuevo.' : 'No se pudieron guardar los cambios. Intenta de nuevo.' })
      } else if (!data) {
        setAviso({ error: true, texto: 'El informe cambió en otra sesión. Copia tus cambios antes de actualizar la página.' })
      } else if (aprobar) {
        await onGuardado()
      } else {
        setVersion(data.actualizado_en)
        setGuardado(c)
        setAviso({ error: false, texto: 'Cambios guardados' })
      }
    } finally {
      setAccion(null)
    }
  }

  async function regenerar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const texto = indicacion.trim()
    if (ocupado || !texto || indicacion.length > 800) return
    setAccion('regenerar')
    setAviso(null)
    try {
      const { error } = await supabase.rpc('regenerar_informe', { p_evaluacion_id: evaluacionId, p_indicaciones: texto })
      if (error) setAviso({ error: true, texto: 'No se pudo solicitar una nueva propuesta. Intenta de nuevo.' })
      else {
        await onGuardado()
        setConfirmar(false)
        setIndicacion('')
      }
    } finally {
      setAccion(null)
    }
  }

  return (
    <Tarjeta className="min-w-0 space-y-6">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-3">
          <Titulo>Informe de Orientación Vocacional y Profesional</Titulo>
          <Etiqueta tono={estadoUi.tono} tamano="md">{estadoUi.texto}</Etiqueta>
          {estado === 'borrador' && <span title={modelo ? `Modelo: ${modelo}` : undefined}><Etiqueta tono="acento">Propuesta generada con IA</Etiqueta></span>}
        </div>
        <p className="text-tinta-2">La inteligencia artificial (IA) redacta la propuesta. El equipo de Consejería Estudiantil revisa la evidencia, edita el texto y aprueba el informe para compartirlo con el estudiante.</p>
        <div className="flex flex-wrap items-center gap-3">
          {!aprobado && (
            <>
              <Boton type="button" tamano="lg" onClick={() => guardar(true)} disabled={ocupado || confirmar || !c.resumen.trim()}>
                {accion === 'aprobar' ? 'Aprobando…' : 'Aprobar informe'}
              </Boton>
              <Boton type="button" variante="fantasma" onClick={() => guardar(false)} disabled={ocupado || confirmar || !sinGuardar}>
                {accion === 'guardar' ? 'Guardando…' : 'Guardar cambios'}
              </Boton>
            </>
          )}
          {estado !== 'pendiente' && (
            <Boton ref={botonRegenerar} variante="secundario" type="button" className="sm:ml-auto" disabled={ocupado} aria-expanded={confirmar}
              aria-controls="indicaciones-propuesta" onClick={() => { setConfirmar(!confirmar); setAviso(null) }}>
              Pedir nueva propuesta a la IA
            </Boton>
          )}
        </div>
        {ultimaIndicacion?.trim() && <p className="text-sm whitespace-pre-wrap break-words text-tinta-2"><strong>Última indicación:</strong> {ultimaIndicacion}</p>}
      </div>

      <div id="indicaciones-propuesta" hidden={!confirmar}>
        {confirmar && (
          <form className="space-y-3 rounded-xl border border-linea bg-fondo p-4 sm:p-5" onSubmit={regenerar}>
            {aprobado && <p className="text-sm text-tinta-2">El estudiante dejará de ver el informe hasta que apruebes la nueva versión.</p>}
            <label className="block space-y-1.5">
              <span className="font-semibold">¿Qué debe corregir o considerar la IA?</span>
              <AreaTexto ref={campoIndicacion} rows={3} required maxLength={800} value={indicacion}
                aria-describedby="limite-indicacion" disabled={ocupado} onChange={(e) => { setIndicacion(e.target.value); setAviso(null) }} />
            </label>
            <p id="limite-indicacion" className="text-right text-sm tabular-nums text-tinta-2">{indicacion.length} de 800 caracteres</p>
            <div className="flex flex-wrap gap-3">
              <Boton type="submit" disabled={ocupado || !indicacion.trim()}>{accion === 'regenerar' ? 'Enviando…' : 'Enviar a la IA'}</Boton>
              <Boton type="button" variante="secundario" disabled={ocupado}
                onClick={() => { setConfirmar(false); setIndicacion(''); setAviso(null); botonRegenerar.current?.focus() }}>Cancelar</Boton>
            </div>
          </form>
        )}
      </div>
      {aviso && <p className={aviso.error ? 'text-sm text-alerta' : 'text-sm font-semibold text-exito'} role={aviso.error ? 'alert' : 'status'}>{aviso.texto}</p>}

      {estado === 'pendiente' && <p className="rounded-xl bg-fondo p-3 text-sm text-tinta-2" role="status">La IA está preparando la propuesta. Al llegar, reemplazará el contenido pendiente.</p>}
      {estado === 'redaccion_manual' && (
        <p className="rounded-xl bg-aviso-suave p-3 text-sm text-aviso" role="status" title={error ?? undefined}>
          La IA no pudo generar la propuesta. Puedes redactar el informe con los puntajes y la evidencia del perfil.
        </p>
      )}

      <div className="grid grid-cols-2 gap-1 rounded-xl bg-hundido p-1 sm:grid-cols-4" role="tablist" aria-label="Secciones del informe">
        {PESTANAS.map((t, i) => (
          <button key={t.id} id={`tab-${t.id}`} type="button" role="tab" aria-controls="contenido-informe" aria-selected={pestana === t.id}
            tabIndex={pestana === t.id ? 0 : -1} onClick={() => setPestana(t.id)}
            onKeyDown={(evento) => {
              const paso = evento.key === 'ArrowLeft' ? -1 : evento.key === 'ArrowRight' ? 1 : 0
              if (!paso) return
              evento.preventDefault()
              const siguiente = PESTANAS[(i + paso + PESTANAS.length) % PESTANAS.length]
              setPestana(siguiente.id)
              evento.currentTarget.parentElement?.querySelector<HTMLButtonElement>(`#tab-${siguiente.id}`)?.focus()
            }}
            className="min-h-11 rounded-lg px-2 py-2 text-sm font-semibold text-tinta-2 hover:text-tinta aria-selected:bg-superficie aria-selected:text-tinta">
            {t.texto}
            {t.id === 'resumen' && c.senales.length > 0 && <span className="ml-1.5 rounded-full bg-alerta px-1.5 text-xs text-white">{c.senales.length}</span>}
          </button>
        ))}
      </div>

      <div id="contenido-informe" role="tabpanel" aria-labelledby={`tab-${pestana}`}>
        <fieldset disabled={aprobado || ocupado || confirmar} className="min-w-0 space-y-6">
          {pestana === 'resumen' && (
            <>
              {c.senales.length > 0 && (
                <section className="space-y-3">
                  <Titulo nivel={3}>Señales para conversar</Titulo>
                  <ul className="space-y-3">
                    {c.senales.map((senal, i) => (
                      <li key={i} className={`space-y-3 rounded-xl border p-4 ${senal.prioridad === 'alta' ? 'border-alerta/25 bg-alerta-suave' : 'border-aviso/25 bg-aviso-suave'}`}>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                          <Etiqueta tono={senal.prioridad === 'alta' ? 'alerta' : 'aviso'}>Prioridad {senal.prioridad}</Etiqueta>
                          <p className="text-xs text-tinta-2">Prioridad sugerida por la IA</p>
                        </div>
                        <h4 className="text-lg font-bold break-words">{senal.texto}</h4>
                        <Evidencias ids={senal.evidencias} fuentes={fuentes} />
                      </li>
                    ))}
                  </ul>
                </section>
              )}
              <label className="block space-y-1.5">
                <span className="font-semibold">Resumen</span>
                <AreaTexto rows={4} value={c.resumen} onChange={(e) => cambiar({ resumen: e.target.value })} />
              </label>
            </>
          )}

          {pestana === 'fortalezas' && (
            <div className="grid items-start gap-5 xl:grid-cols-2">
              <section className="space-y-3">
                <Titulo nivel={3}>Fortalezas</Titulo>
                {c.fortalezas.map((f, i) => (
                  <TarjetaEvidencia key={i} ids={f.evidencias} fuentes={fuentes}>
                    <h4 className="text-lg font-bold">Fortaleza {i + 1}</h4>
                    <label className="block space-y-1"><span className="text-sm font-semibold">Descripción de la fortaleza {i + 1}</span>
                      <AreaTexto rows={2} value={f.texto} onChange={(e) => cambiar({ fortalezas: c.fortalezas.map((x, j) => i === j ? { ...x, texto: e.target.value } : x) })} />
                    </label>
                  </TarjetaEvidencia>
                ))}
                {!aprobado && <Agregar texto="Agregar fortaleza" onClick={() => cambiar({ fortalezas: [...c.fortalezas, { texto: '', evidencias: [] }] })} />}
              </section>
              <section className="space-y-3">
                <Titulo nivel={3}>Áreas para explorar</Titulo>
                {c.areas_para_explorar.map((a, i) => (
                  <TarjetaEvidencia key={i} ids={a.evidencias} fuentes={fuentes}>
                    <label className="block space-y-1"><span className="text-sm font-semibold">Nombre del área {i + 1}</span>
                      <Campo className="font-bold !text-lg" value={a.area} onChange={(e) => cambiar({ areas_para_explorar: c.areas_para_explorar.map((x, j) => i === j ? { ...x, area: e.target.value } : x) })} />
                    </label>
                    <label className="block space-y-1"><span className="text-sm font-semibold">Descripción del área {i + 1}</span>
                      <AreaTexto rows={2} value={a.por_que} onChange={(e) => cambiar({ areas_para_explorar: c.areas_para_explorar.map((x, j) => i === j ? { ...x, por_que: e.target.value } : x) })} />
                    </label>
                  </TarjetaEvidencia>
                ))}
                {!aprobado && <Agregar texto="Agregar área" onClick={() => cambiar({ areas_para_explorar: [...c.areas_para_explorar, { area: '', por_que: '', evidencias: [] }] })} />}
              </section>
            </div>
          )}

          {pestana === 'foda' && (
            <section className="space-y-3">
              <Titulo nivel={3}>Fortalezas, oportunidades, debilidades y amenazas (FODA)</Titulo>
              {!aprobado && <p className="text-sm text-tinta-2">Escribe un elemento por línea en cada cuadrante.</p>}
              <div className="grid gap-3 sm:grid-cols-2">
                {FODA.map(({ clave, titulo, color }) => (
                  <label key={clave} className={`block space-y-2 rounded-xl border p-4 ${color}`}>
                    <span className="text-lg font-bold">{titulo}</span>
                    <AreaTexto rows={4} value={c.foda[clave].join('\n')} onChange={(e) => cambiar({ foda: { ...c.foda, [clave]: e.target.value.split('\n') } })} />
                  </label>
                ))}
              </div>
            </section>
          )}

          {/* Pestaña oculta por ahora; para volver a mostrarla, descomenta 'sesion' en PESTANAS. */}
          {pestana === 'sesion' && (
            <section className="space-y-3">
              <Titulo nivel={3}>Preguntas sugeridas para la conversación</Titulo>
              <p className="text-sm text-tinta-2">Sirven para preparar la sesión individual con el estudiante. Las respuestas no se registran en la plataforma.</p>
              <ol className="space-y-3">
                {c.preguntas_sesion.map((pregunta, i) => (
                  <li key={i} className="flex flex-wrap items-end gap-3 rounded-xl border border-linea bg-fondo p-4">
                    <label className="min-w-0 flex-1 basis-48 space-y-1"><span className="text-sm font-semibold">Pregunta {i + 1}</span>
                      <AreaTexto rows={2} value={pregunta} onChange={(e) => cambiar({ preguntas_sesion: c.preguntas_sesion.map((x, j) => i === j ? e.target.value : x) })} />
                    </label>
                    {!aprobado && <Boton type="button" variante="secundario" aria-label={`Quitar pregunta ${i + 1}`} onClick={() => cambiar({ preguntas_sesion: c.preguntas_sesion.filter((_, j) => i !== j) })}>Quitar</Boton>}
                  </li>
                ))}
              </ol>
              {!aprobado && <Agregar texto="Agregar pregunta" onClick={() => cambiar({ preguntas_sesion: [...c.preguntas_sesion, ''] })} />}
            </section>
          )}
        </fieldset>
      </div>
    </Tarjeta>
  )
}
