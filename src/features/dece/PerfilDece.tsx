import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Cargando, Etiqueta, Tarjeta, Titulo } from '../../components/ui'
import { supabase } from '../../lib/supabase'
import { leerContenido } from '../../types/informe'
import { porcentajeAsistencia, promediosPorMateria } from '../perfil/metricas'
import { Trayectoria, type EvaluacionResumen } from '../perfil/Trayectoria'
import { ESTADO_UI } from './estados'
import type { EstadoInforme } from './ordenCola'
import { EditorInforme } from './EditorInforme'
import type { FuentesEvidencia } from './evidencias'

const ANIO_ACTUAL = '2025-2026'

type Informe = { id: string; estado: EstadoInforme; contenido: unknown; modelo: string | null; error: string | null }
type Perfil = {
  codigo: string
  estudiante: { codigo: string; nombre_ficticio: string; curso: string; paralelo: string; necesidad_educativa: string }
  evaluaciones: EvaluacionResumen[]
  fuentes: FuentesEvidencia
  observaciones: { id: number; docente_codigo: string; fecha: string; texto: string }[]
  informe: Informe | null
}
type Estado = { tipo: 'cargando' } | { tipo: 'no_encontrado' } | { tipo: 'error' } | { tipo: 'listo'; perfil: Perfil }

export function PerfilDece() {
  const { codigo = '' } = useParams()
  const [estado, setEstado] = useState<Estado>({ tipo: 'cargando' })
  const codigoVigente = useRef(codigo)
  useEffect(() => { codigoVigente.current = codigo }, [codigo])

  const cargar = useCallback(async () => {
    const pedido = codigo
    const [est, evs, notas, asis, obs, inf] = await Promise.all([
      supabase.from('estudiantes').select('codigo, nombre_ficticio, curso, paralelo, necesidad_educativa').eq('codigo', pedido).maybeSingle(),
      supabase.from('evaluaciones').select('id, anio_lectivo, curso, codigo_riasec, puntajes').eq('estudiante_codigo', pedido).order('anio_lectivo').order('creada_en'),
      supabase.from('notas').select('materia, nota').eq('estudiante_codigo', pedido).eq('anio_lectivo', ANIO_ACTUAL),
      supabase.from('asistencia').select('estado').eq('estudiante_codigo', pedido),
      supabase.from('observaciones').select('id, docente_codigo, fecha, texto').eq('estudiante_codigo', pedido).order('fecha'),
      supabase.from('informes').select('id, estado, contenido, modelo, error').eq('estudiante_codigo', pedido).order('actualizado_en', { ascending: false }).limit(1),
    ])
    // Ignora respuestas de un estudiante anterior si el DECE ya navegó a otro.
    if (pedido !== codigoVigente.current) return
    if (est.error || evs.error) { setEstado({ tipo: 'error' }); return }
    if (!est.data) { setEstado({ tipo: 'no_encontrado' }); return }
    const evaluaciones = (evs.data ?? []) as EvaluacionResumen[]
    const observaciones = obs.data ?? []
    setEstado({
      tipo: 'listo',
      perfil: {
        codigo: pedido,
        estudiante: est.data,
        evaluaciones,
        observaciones,
        informe: (inf.data?.[0] as Informe) ?? null,
        fuentes: {
          asistencia_pct: porcentajeAsistencia(asis.data ?? []),
          promedios: promediosPorMateria(notas.data ?? []),
          observaciones,
          evaluaciones,
        },
      },
    })
  }, [codigo])

  useEffect(() => {
    setEstado({ tipo: 'cargando' })
    cargar()
  }, [cargar])

  // Mientras n8n prepara el borrador, consulta cada 3 s.
  const esperando = estado.tipo === 'listo' && estado.perfil.informe?.estado === 'pendiente'
  useEffect(() => {
    if (!esperando) return
    const t = setInterval(cargar, 3000)
    return () => clearInterval(t)
  }, [esperando, cargar])

  if (estado.tipo === 'cargando') return <Cargando />
  if (estado.tipo !== 'listo') {
    return (
      <div className="space-y-4">
        <Link to="/dece" className="text-sm text-acento hover:underline">← Casos</Link>
        <p className="text-tinta-2" role="alert">
          {estado.tipo === 'no_encontrado' ? `No existe un estudiante con el código ${codigo}.` : 'No se pudo cargar el perfil. Revisa tu conexión e intenta de nuevo.'}
        </p>
      </div>
    )
  }

  const { perfil } = estado
  const { estudiante, fuentes, informe } = perfil
  const promedioGeneral = fuentes.promedios.length ? fuentes.promedios.reduce((x, p) => x + p.promedio, 0) / fuentes.promedios.length : null

  return (
    <div className="space-y-6">
      <Link to="/dece" className="text-sm text-acento hover:underline">← Casos</Link>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <p className="text-sm font-semibold text-marca">{estudiante.codigo} · {estudiante.curso} {estudiante.paralelo}</p>
          <Titulo nivel={1}>{estudiante.nombre_ficticio}</Titulo>
        </div>
        <div className="flex flex-wrap gap-2">
          {estudiante.necesidad_educativa !== 'ninguna' && <Etiqueta tono="aviso">NEE registrada: {estudiante.necesidad_educativa}</Etiqueta>}
          {informe && <Etiqueta tono={ESTADO_UI[informe.estado].tono}>{ESTADO_UI[informe.estado].texto}</Etiqueta>}
        </div>
      </div>

      <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { t: 'Asistencia', v: fuentes.asistencia_pct === null ? '—' : `${fuentes.asistencia_pct} %`, alerta: fuentes.asistencia_pct !== null && fuentes.asistencia_pct < 85 },
          { t: 'Promedio general', v: promedioGeneral === null ? '—' : promedioGeneral.toFixed(2), alerta: promedioGeneral !== null && promedioGeneral < 7 },
          { t: 'Intereses actuales', v: perfil.evaluaciones.at(-1)?.codigo_riasec ?? 'Sin actividad', alerta: false },
          { t: 'Observaciones docentes', v: String(perfil.observaciones.length), alerta: false },
        ].map((k) => (
          <div key={k.t} className={`rounded-2xl p-4 ring-1 ${k.alerta ? 'bg-alerta-suave ring-alerta/20' : 'bg-superficie ring-linea/70'}`}>
            <dt className="text-xs font-bold uppercase tracking-wider text-tinta-3">{k.t}</dt>
            <dd className={`mt-1 text-2xl font-extrabold tabular-nums ${k.alerta ? 'text-alerta' : ''}`}>{k.v}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.45fr)]">
        <div className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <Tarjeta className="space-y-3">
            <Titulo>Trayectoria RIASEC</Titulo>
            <Trayectoria evaluaciones={perfil.evaluaciones} />
          </Tarjeta>
          <Tarjeta className="space-y-3">
            <div className="flex items-baseline justify-between">
              <Titulo>Datos académicos {ANIO_ACTUAL}</Titulo>
              <span className={`text-sm tabular-nums ${fuentes.asistencia_pct !== null && fuentes.asistencia_pct < 85 ? 'font-semibold text-alerta' : 'text-tinta-2'}`}>
                Asistencia {fuentes.asistencia_pct ?? '—'} %
              </span>
            </div>
            <ul className="space-y-1 text-sm">
              {fuentes.promedios.map((p) => (
                <li key={p.materia} className="flex justify-between">
                  <span className="text-tinta-2">{p.materia}</span>
                  <span className={`tabular-nums ${p.promedio < 7 ? 'font-semibold text-alerta' : ''}`}>{p.promedio.toFixed(2)}</span>
                </li>
              ))}
            </ul>
          </Tarjeta>
          <Tarjeta className="space-y-3">
            <Titulo>Observaciones docentes</Titulo>
            <ul className="space-y-3 text-sm">
              {perfil.observaciones.map((o) => (
                <li key={o.id}>
                  <p className="text-xs text-tinta-3">OBS-{o.id} · {o.docente_codigo} · {o.fecha}</p>
                  <p>{o.texto}</p>
                </li>
              ))}
            </ul>
          </Tarjeta>
        </div>

        <div>
          {!informe ? (
            <Tarjeta><p className="text-sm text-tinta-2">Este estudiante aún no completó su actividad OVP de este año.</p></Tarjeta>
          ) : (
            <EditorInforme
              key={`${informe.id}-${informe.estado}`}
              informeId={informe.id}
              estado={informe.estado}
              inicial={leerContenido(informe.contenido)}
              modelo={informe.modelo}
              error={informe.error}
              fuentes={fuentes}
              onGuardado={cargar}
            />
          )}
        </div>
      </div>
    </div>
  )
}
