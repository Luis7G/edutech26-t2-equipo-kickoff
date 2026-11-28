import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Cargando, Etiqueta, Tarjeta, Titulo } from '../../components/ui'
import { supabase } from '../../lib/supabase'
import { leerContenido } from '../../types/informe'
import { porcentajeAsistencia, promediosPorMateria } from '../perfil/metricas'
import type { EvaluacionResumen } from '../perfil/Trayectoria'
import { ESTADO_UI } from './estados'
import type { EstadoInforme } from './ordenCola'
import { IndicadoresPerfil } from './IndicadoresPerfil'
import { EditorInforme } from './EditorInforme'
import type { FuentesEvidencia } from './evidencias'

const ANIO_ACTUAL = '2025-2026'

type Informe = { id: string; evaluacion_id: string; estado: EstadoInforme; contenido: unknown; modelo: string | null; error: string | null }
type Perfil = {
  asistencia: { estado: string }[]
  estudiante: { codigo: string; nombre_ficticio: string; curso: string; paralelo: string; necesidad_educativa: string }
  evaluaciones: EvaluacionResumen[]
  fuentes: FuentesEvidencia
  observaciones: { id: number; docente_codigo: string; fecha: string; texto: string }[]
  informe: Informe | null
}
type Estado = { tipo: 'cargando' } | { tipo: 'no_encontrado' } | { tipo: 'error' } | { tipo: 'listo'; perfil: Perfil }

export function PerfilDece() {
  const { codigo = '' } = useParams()
  return <PerfilCaso key={codigo} codigo={codigo} />
}

function VolverCasos() {
  return (
    <Link to="/dece/casos" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-linea bg-superficie px-4 font-semibold text-marca-oscuro hover:bg-marca-suave">
      <svg aria-hidden width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M16 10H4m5-5-5 5 5 5" strokeLinecap="round" strokeLinejoin="round" /></svg>
      Casos
    </Link>
  )
}

function PerfilCaso({ codigo }: { codigo: string }) {
  const [estado, setEstado] = useState<Estado>({ tipo: 'cargando' })
  const carga = useRef(0)

  const cargar = useCallback(async () => {
    const turno = ++carga.current
    const [est, evs, notas, asis, obs, inf, docentes] = await Promise.all([
      supabase.from('estudiantes').select('codigo, nombre_ficticio, curso, paralelo, necesidad_educativa').eq('codigo', codigo).maybeSingle(),
      supabase.from('evaluaciones').select('id, anio_lectivo, curso, codigo_riasec, puntajes').eq('estudiante_codigo', codigo).order('anio_lectivo').order('creada_en'),
      supabase.from('notas').select('materia, nota').eq('estudiante_codigo', codigo).eq('anio_lectivo', ANIO_ACTUAL),
      supabase.from('asistencia').select('estado').eq('estudiante_codigo', codigo),
      supabase.from('observaciones').select('id, docente_codigo, fecha, texto').eq('estudiante_codigo', codigo).order('fecha'),
      supabase.from('informes').select('id, evaluacion_id, estado, contenido, modelo, error').eq('estudiante_codigo', codigo).order('actualizado_en', { ascending: false }).limit(1),
      supabase.from('docentes').select('codigo, materia_principal'),
    ])
    if (turno !== carga.current) return
    if (est.error || evs.error || notas.error || asis.error || obs.error || inf.error) { setEstado({ tipo: 'error' }); return }
    if (!est.data) { setEstado({ tipo: 'no_encontrado' }); return }
    const evaluaciones = (evs.data ?? []) as EvaluacionResumen[]
    const observaciones = obs.data ?? []
    setEstado({
      tipo: 'listo',
      perfil: {
        asistencia: asis.data ?? [],
        estudiante: est.data,
        evaluaciones,
        observaciones,
        informe: (inf.data?.[0] as Informe) ?? null,
        fuentes: {
          asistencia_pct: porcentajeAsistencia(asis.data ?? []),
          promedios: promediosPorMateria(notas.data ?? []),
          observaciones,
          docentes: docentes.data ?? [],
          evaluaciones,
        },
      },
    })
  }, [codigo])

  useEffect(() => {
    const inicial = setTimeout(cargar, 0)
    return () => { clearTimeout(inicial); carga.current += 1 }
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
        <VolverCasos />
        <p className="text-tinta-2" role="alert">
          {estado.tipo === 'no_encontrado' ? `No existe un estudiante con el código ${codigo}.` : 'No se pudo cargar el perfil. Revisa tu conexión e intenta de nuevo.'}
        </p>
      </div>
    )
  }

  const { perfil } = estado
  const { estudiante, fuentes, informe } = perfil

  return (
    <div className="space-y-6">
      <VolverCasos />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <p className="text-base font-semibold text-marca lg:text-lg">{estudiante.codigo} · {estudiante.curso} {estudiante.paralelo}</p>
          <Titulo nivel={1}>{estudiante.nombre_ficticio}</Titulo>
        </div>
        <div className="flex flex-wrap gap-2">
          {estudiante.necesidad_educativa !== 'ninguna' && <Etiqueta tono="aviso">NEE (necesidades educativas especiales): {estudiante.necesidad_educativa}</Etiqueta>}
          {informe && <Etiqueta tono={ESTADO_UI[informe.estado].tono}>{ESTADO_UI[informe.estado].texto}</Etiqueta>}
        </div>
      </div>

      <IndicadoresPerfil asistencia={perfil.asistencia} fuentes={fuentes} evaluaciones={perfil.evaluaciones} observaciones={perfil.observaciones} />

      {!informe ? (
        <Tarjeta><p className="text-sm text-tinta-2">Este estudiante aún no completó su actividad de Orientación Vocacional y Profesional (OVP) de este año.</p></Tarjeta>
      ) : (
        <EditorInforme
          key={`${informe.id}-${informe.estado}`}
          informeId={informe.id}
          evaluacionId={informe.evaluacion_id}
          estado={informe.estado}
          inicial={leerContenido(informe.contenido)}
          modelo={informe.modelo}
          error={informe.error}
          fuentes={fuentes}
          onGuardado={cargar}
        />
      )}
    </div>
  )
}
