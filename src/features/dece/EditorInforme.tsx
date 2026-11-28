import { useState } from 'react'
import { AreaTexto, Boton, Campo, Etiqueta, Tarjeta, Titulo } from '../../components/ui'
import { supabase } from '../../lib/supabase'
import { limpiarParaAprobar, type ContenidoInforme } from '../../types/informe'
import type { EstadoInforme } from './ordenCola'
import { describirEvidencia, type FuentesEvidencia } from './evidencias'

type Props = {
  informeId: string
  estado: EstadoInforme
  inicial: ContenidoInforme
  modelo: string | null
  error: string | null
  fuentes: FuentesEvidencia
  onGuardado: () => void
}

const FODA = ['fortalezas', 'oportunidades', 'debilidades', 'amenazas'] as const
const PESTANAS = [
  { id: 'resumen', texto: 'Resumen y señales' },
  { id: 'fortalezas', texto: 'Fortalezas y áreas' },
  { id: 'foda', texto: 'FODA' },
  { id: 'sesion', texto: 'Sesión individual' },
] as const
type Pestana = (typeof PESTANAS)[number]['id']
const lineas = (texto: string) => texto.split('\n')

function Evidencias({ ids, fuentes }: { ids: string[]; fuentes: FuentesEvidencia }) {
  if (ids.length === 0) return null
  return (
    <ul className="mt-1 flex flex-wrap gap-1">
      {ids.map((id) => <li key={id} className="rounded-md bg-fondo px-2 py-0.5 text-xs text-tinta-2 ring-1 ring-linea" title={id}>{describirEvidencia(id, fuentes)}</li>)}
    </ul>
  )
}

function Agregar({ texto, onClick }: { texto: string; onClick: () => void }) {
  return <button type="button" className="text-sm font-medium text-acento hover:underline" onClick={onClick}>+ {texto}</button>
}

export function EditorInforme({ informeId, estado, inicial, modelo, error, fuentes, onGuardado }: Props) {
  const [c, setC] = useState<ContenidoInforme>(inicial)
  const [guardando, setGuardando] = useState(false)
  const [aviso, setAviso] = useState<string | null>(null)
  const aprobado = estado === 'aprobado'
  const [pestana, setPestana] = useState<Pestana>('resumen')

  async function aprobar() {
    setGuardando(true)
    setAviso(null)
    const limpio = limpiarParaAprobar(c)
    const { data: usuario } = await supabase.auth.getUser()
    const ahora = new Date().toISOString()
    const { error } = await supabase.from('informes').update({
      contenido: limpio, estado: 'aprobado', tiene_senales: limpio.senales.length > 0,
      aprobado_por: usuario.user?.id, aprobado_en: ahora, actualizado_en: ahora,
    }).eq('id', informeId)
    setGuardando(false)
    if (error) { setAviso('No se pudo aprobar. Intenta de nuevo.'); return }
    onGuardado()
  }

  return (
    <Tarjeta className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1.5">
          <Titulo>Informe OVP</Titulo>
        {estado === 'borrador' && <span title={modelo ? `Modelo: ${modelo}` : undefined}><Etiqueta tono="acento">✨ Propuesta generada con IA · revisa antes de aprobar</Etiqueta></span>}
        {estado === 'aprobado' && <Etiqueta tono="exito">Aprobado por el DECE</Etiqueta>}
        </div>
        {!aprobado && <Boton onClick={aprobar} disabled={guardando || c.resumen.trim() === ''}>{guardando ? 'Aprobando…' : 'Aprobar informe'}</Boton>}
      </div>

      {estado === 'pendiente' && (
        <p className="rounded-xl bg-fondo p-3 text-sm text-tinta-2" role="status">
          Estamos integrando el perfil y preparando la propuesta de informe. Aparecerá aquí en unos segundos; si prefieres, puedes empezar a redactarlo a mano.
        </p>
      )}
      {estado === 'redaccion_manual' && (
        <p className="rounded-xl bg-aviso-suave p-3 text-sm text-aviso" role="status">
          No fue posible generar una propuesta automática{error ? ` (${error})` : ''}. Los puntajes y la evidencia siguen disponibles para que redactes el informe.
        </p>
      )}

      <div className="flex gap-1 overflow-x-auto rounded-2xl bg-hundido p-1" role="tablist" aria-label="Secciones del informe">
        {PESTANAS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={pestana === t.id} onClick={() => setPestana(t.id)}
            className={`flex-1 shrink-0 rounded-xl px-3 py-2 text-sm font-semibold transition ${pestana === t.id ? 'bg-superficie text-tinta shadow-(--shadow-suave)' : 'text-tinta-2 hover:text-tinta'}`}>
            {t.texto}{t.id === 'resumen' && c.senales.length > 0 && <span className="ml-1.5 rounded-full bg-alerta px-1.5 text-xs text-white">{c.senales.length}</span>}
          </button>
        ))}
      </div>

      {pestana === 'resumen' && (
        <div className="space-y-6">
      {c.senales.length > 0 && (
        <section className="space-y-2">
          <Titulo nivel={3}>Señales para conversar</Titulo>
          <p className="text-xs text-tinta-3">Patrones en la evidencia. No son diagnósticos.</p>
          <ul className="space-y-2">
            {c.senales.map((s, i) => (
              <li key={i} className={`rounded-xl p-3 ring-1 ${s.prioridad === 'alta' ? 'bg-alerta-suave ring-alerta/20' : 'bg-aviso-suave ring-aviso/20'}`}>
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-medium">{s.texto}</p>
                  {!aprobado && <button type="button" className="text-xs text-tinta-2 hover:text-tinta" onClick={() => setC({ ...c, senales: c.senales.filter((_, j) => j !== i) })}>Descartar</button>}
                </div>
                <Evidencias ids={s.evidencias} fuentes={fuentes} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <label className="block space-y-1">
        <Titulo nivel={3}>Resumen</Titulo>
        <AreaTexto rows={4} value={c.resumen} disabled={aprobado} onChange={(e) => setC({ ...c, resumen: e.target.value })} />
      </label>

        </div>
      )}
      {pestana === 'fortalezas' && (
        <div className="space-y-6">
      <section className="space-y-2">
        <Titulo nivel={3}>Fortalezas</Titulo>
        {c.fortalezas.map((f, i) => (
          <div key={i}>
            <Campo value={f.texto} disabled={aprobado} aria-label={`Fortaleza ${i + 1}`} onChange={(e) => setC({ ...c, fortalezas: c.fortalezas.map((x, j) => (j === i ? { ...x, texto: e.target.value } : x)) })} />
            <Evidencias ids={f.evidencias} fuentes={fuentes} />
          </div>
        ))}
        {!aprobado && <Agregar texto="Agregar fortaleza" onClick={() => setC({ ...c, fortalezas: [...c.fortalezas, { texto: '', evidencias: [] }] })} />}
      </section>

      <section className="space-y-2">
        <Titulo nivel={3}>Áreas para explorar</Titulo>
        {c.areas_para_explorar.map((a, i) => (
          <div key={i} className="space-y-1">
            <Campo className="font-semibold" value={a.area} disabled={aprobado} placeholder="Área" aria-label={`Área ${i + 1}`} onChange={(e) => setC({ ...c, areas_para_explorar: c.areas_para_explorar.map((x, j) => (j === i ? { ...x, area: e.target.value } : x)) })} />
            <AreaTexto rows={2} value={a.por_que} disabled={aprobado} placeholder="¿Por qué?" aria-label={`Motivo del área ${i + 1}`} onChange={(e) => setC({ ...c, areas_para_explorar: c.areas_para_explorar.map((x, j) => (j === i ? { ...x, por_que: e.target.value } : x)) })} />
            <Evidencias ids={a.evidencias} fuentes={fuentes} />
          </div>
        ))}
        {!aprobado && <Agregar texto="Agregar área" onClick={() => setC({ ...c, areas_para_explorar: [...c.areas_para_explorar, { area: '', por_que: '', evidencias: [] }] })} />}
      </section>

        </div>
      )}
      {pestana === 'foda' && (
        <div className="space-y-6">
      <section className="space-y-2">
        <Titulo nivel={3}>FODA</Titulo>
        <div className="grid gap-2 sm:grid-cols-2">
          {FODA.map((k) => (
            <label key={k} className="block space-y-1">
              <span className="text-xs font-medium uppercase tracking-wide text-tinta-3">{k}</span>
              <AreaTexto rows={3} value={c.foda[k].join('\n')} disabled={aprobado} onChange={(e) => setC({ ...c, foda: { ...c.foda, [k]: lineas(e.target.value) } })} />
            </label>
          ))}
        </div>
        <span className="text-xs text-tinta-3">Un elemento por línea.</span>
      </section>

        </div>
      )}
      {pestana === 'sesion' && (
        <div className="space-y-6">
      <label className="block space-y-1">
        <Titulo nivel={3}>Preguntas para la sesión individual</Titulo>
        <AreaTexto rows={5} value={c.preguntas_sesion.join('\n')} disabled={aprobado} onChange={(e) => setC({ ...c, preguntas_sesion: lineas(e.target.value) })} />
        <span className="text-xs text-tinta-3">Una pregunta por línea.</span>
      </label>

      <label className="block space-y-1">
        <Titulo nivel={3}>Ajustes para la sesión</Titulo>
        <AreaTexto rows={2} value={c.ajustes_sesion} disabled={aprobado} onChange={(e) => setC({ ...c, ajustes_sesion: e.target.value })} />
      </label>

        </div>
      )}
      {!aprobado && (
        <div className="flex flex-col items-end gap-2 border-t border-linea pt-4">
          {aviso && <p className="text-sm text-alerta" role="alert">{aviso}</p>}
          <p className="text-xs text-tinta-3">Al aprobar, el estudiante podrá ver su resumen y sus áreas para explorar.</p>
        </div>
      )}
    </Tarjeta>
  )
}
