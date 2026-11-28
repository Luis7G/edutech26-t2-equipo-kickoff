import { useCallback, useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Cargando, Etiqueta, Tarjeta, Titulo } from '../../components/ui'
import { supabase } from '../../lib/supabase'
import { leerContenido, type ContenidoInforme } from '../../types/informe'
import { porcentajeAsistencia, promediosPorMateria } from '../perfil/metricas'
import { Trayectoria, type EvaluacionResumen } from '../perfil/Trayectoria'
import { ESTADO_UI } from './estados'
import type { EstadoInforme } from './ordenCola'
import { EditorInforme } from './EditorInforme'
import type { FuentesEvidencia } from './evidencias'

type Informe = { id: string; estado: EstadoInforme; contenido: unknown; modelo: string | null; error: string | null; aprobado_en: string | null }
type Perfil = {
  estudiante: { codigo: string; nombre_ficticio: string; curso: string; paralelo: string; necesidad_educativa: string }
  evaluaciones: EvaluacionResumen[]
  fuentes: FuentesEvidencia
  observaciones: { id: number; docente_codigo: string; fecha: string; texto: string }[]
  informe: Informe | null
}

export function PerfilDece() {
  const { codigo = '' } = useParams()
  const [perfil, setPerfil] = useState<Perfil | null>(null)

  const cargar = useCallback(async () => {
    const [est, evs, notas, asis, obs, inf] = await Promise.all([
      supabase.from('estudiantes').select('codigo, nombre_ficticio, curso, paralelo, necesidad_educativa').eq('codigo', codigo).single(),
      supabase.from('evaluaciones').select('id, anio_lectivo, curso, codigo_riasec, puntajes').eq('estudiante_codigo', codigo).order('anio_lectivo').order('creada_en'),
      supabase.from('notas').select('materia, nota').eq('estudiante_codigo', codigo),
      supabase.from('asistencia').select('estado').eq('estudiante_codigo', codigo),
      supabase.from('observaciones').select('id, docente_codigo, fecha, texto').eq('estudiante_codigo', codigo).order('fecha'),
      supabase.from('informes').select('id, estado, contenido, modelo, error, aprobado_en').eq('estudiante_codigo', codigo).order('actualizado_en', { ascending: false }).limit(1),
    ])
    if (!est.data) return
    const evaluaciones = (evs.data ?? []) as EvaluacionResumen[]
    const observaciones = obs.data ?? []
    setPerfil({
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
    })
  }, [codigo])

  useEffect(() => { cargar() }, [cargar])

  // Mientras n8n prepara el borrador, consulta cada 3 s.
  const esperando = perfil?.informe?.estado === 'pendiente'
  useEffect(() => {
    if (!esperando) return
    const t = setInterval(cargar, 3000)
    return () => clearInterval(t)
  }, [esperando, cargar])

  if (!perfil) return <Cargando />
  const { estudiante, fuentes, informe } = perfil

  return (
    <div className="space-y-6">
      <Link to="/dece" className="text-sm text-acento hover:underline">← Casos</Link>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <p className="font-mono text-sm text-tinta-2">{estudiante.codigo} · {estudiante.curso} {estudiante.paralelo}</p>
          <Titulo nivel={1}>{estudiante.nombre_ficticio}</Titulo>
        </div>
        <div className="flex flex-wrap gap-2">
          {estudiante.necesidad_educativa !== 'ninguna' && <Etiqueta tono="aviso">NEE registrada: {estudiante.necesidad_educativa}</Etiqueta>}
          {informe && <Etiqueta tono={ESTADO_UI[informe.estado].tono}>{ESTADO_UI[informe.estado].texto}</Etiqueta>}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.35fr]">
        <div className="space-y-6">
          <Tarjeta className="space-y-3">
            <Titulo>Trayectoria RIASEC</Titulo>
            <Trayectoria evaluaciones={perfil.evaluaciones} />
          </Tarjeta>
          <Tarjeta className="space-y-3">
            <div className="flex items-baseline justify-between">
              <Titulo>Datos académicos</Titulo>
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
          ) : informe.estado === 'pendiente' ? (
            <Tarjeta className="space-y-2" >
              <Titulo>Preparando borrador…</Titulo>
              <p className="text-sm text-tinta-2" role="status">n8n está integrando el perfil y redactando el borrador. Se actualizará solo en unos segundos.</p>
            </Tarjeta>
          ) : (
            <EditorInforme
              key={informe.id}
              informeId={informe.id}
              estado={informe.estado}
              inicial={leerContenido(informe.contenido) as ContenidoInforme}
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
