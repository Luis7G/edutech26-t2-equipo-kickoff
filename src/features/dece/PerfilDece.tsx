import { useCallback, useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Cargando, Etiqueta, Tarjeta, Titulo } from '../../components/ui'
import { EnlaceVolver } from '../../components/EnlaceVolver'
import { leerTodas } from '../../lib/leerTodas'
import { supabase } from '../../lib/supabase'
import { leerContenido } from '../../types/informe'
import { porcentajeAsistencia, promediosPorMateria } from '../perfil/metricas'
import type { EvaluacionResumen } from '../perfil/Trayectoria'
import type { EstadoInforme } from './ordenCola'
import { IndicadoresPerfil, type Detalle } from './IndicadoresPerfil'
import { EditorInforme } from './EditorInforme'
import type { FuentesEvidencia } from './evidencias'
import { alertasAutomaticas } from './alertas'

import { ANIO_LECTIVO_DEMO, anioLectivo, nombresIntereses, type NotaParcial, type RegistroAsistencia } from './detallesPerfil'
import { PaginaAsistencia, PaginaIntereses, PaginaNotas, PaginaObservaciones } from './PaginasDetalle'

const TITULOS = {
  asistencia: 'Asistencia',
  notas: 'Notas por materia',
  intereses: 'Intereses actuales',
  observaciones: 'Observaciones docentes',
} as const

type Informe = { id: string; evaluacion_id: string; actualizado_en: string; estado: EstadoInforme; contenido: unknown; indicaciones: string | null; modelo: string | null; error: string | null }
type Perfil = {
  asistencia: RegistroAsistencia[]
  notas: NotaParcial[]
  estudiante: { codigo: string; nombre_ficticio: string; curso: string; paralelo: string; necesidad_educativa: string }
  evaluaciones: EvaluacionResumen[]
  fuentes: FuentesEvidencia
  observaciones: { id: number; docente_codigo: string; fecha: string; texto: string }[]
  informe: Informe | null
}
type Estado = { tipo: 'cargando' } | { tipo: 'no_encontrado' } | { tipo: 'error' } | { tipo: 'listo'; perfil: Perfil }

export function PerfilDece({ detalle }: { detalle?: Detalle }) {
  const { codigo = '' } = useParams()
  return <PerfilCaso key={codigo} codigo={codigo} detalle={detalle} />
}

function PerfilCaso({ codigo, detalle }: { codigo: string; detalle?: Detalle }) {
  const [estado, setEstado] = useState<Estado>({ tipo: 'cargando' })
  const carga = useRef(0)
  const cabecera = useRef<HTMLDivElement>(null)

  useEffect(() => {
    window.scrollTo(0, 0)
    if (detalle) cabecera.current?.focus({ preventScroll: true })
  }, [detalle, estado.tipo])

  const cargar = useCallback(async () => {
    const turno = ++carga.current
    const [est, evs, notas, asis, obs, inf, docentes] = await Promise.all([
      supabase.from('estudiantes').select('codigo, nombre_ficticio, curso, paralelo, necesidad_educativa').eq('codigo', codigo).maybeSingle(),
      supabase.from('evaluaciones').select('id, anio_lectivo, curso, codigo_riasec, puntajes').eq('estudiante_codigo', codigo).order('anio_lectivo').order('creada_en'),
      supabase.from('notas').select('materia, nota, quimestre, parcial').eq('estudiante_codigo', codigo).eq('anio_lectivo', ANIO_LECTIVO_DEMO),
      leerTodas((desde, hasta) => supabase.from('asistencia').select('fecha, estado').eq('estudiante_codigo', codigo).order('id').range(desde, hasta)),
      leerTodas((desde, hasta) => supabase.from('observaciones').select('id, docente_codigo, fecha, texto').eq('estudiante_codigo', codigo).order('fecha').order('id').range(desde, hasta)),
      supabase.from('informes').select('id, evaluacion_id, actualizado_en, estado, contenido, indicaciones, modelo, error').eq('estudiante_codigo', codigo).order('actualizado_en', { ascending: false }).limit(1),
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
        asistencia: (asis.data ?? []) as RegistroAsistencia[],
        notas: notas.data ?? [],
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
        <EnlaceVolver a={detalle ? `/dece/${codigo}` : "/dece/casos"} texto={detalle ? "Volver al perfil" : "Casos"} />
        <p className="text-tinta-2" role="alert">
          {estado.tipo === 'no_encontrado' ? `No existe un estudiante con el código ${codigo}.` : 'No se pudo cargar el perfil. Revisa tu conexión e intenta de nuevo.'}
        </p>
      </div>
    )
  }

  const { perfil } = estado
  const { estudiante, fuentes, informe } = perfil
  if (detalle) {
    return (
      <div className="space-y-6">
        <EnlaceVolver a={`/dece/${codigo}`} texto="Volver al perfil" />
        <div ref={cabecera} tabIndex={-1} className="space-y-1 outline-none!">
          <p className="text-base font-semibold text-marca lg:text-lg">{estudiante.nombre_ficticio} · {estudiante.curso} {estudiante.paralelo}</p>
          <Titulo nivel={1}>{TITULOS[detalle]}</Titulo>
        </div>
        {detalle === 'asistencia' && <PaginaAsistencia registros={perfil.asistencia} />}
        {detalle === 'notas' && <PaginaNotas notas={perfil.notas} />}
        {detalle === 'intereses' && <PaginaIntereses evaluaciones={perfil.evaluaciones} />}
        {detalle === 'observaciones' && <PaginaObservaciones observaciones={perfil.observaciones} fuentes={fuentes} />}
      </div>
    )
  }

  const asistencia = fuentes.asistencia_pct
  const promedio = fuentes.promedios.length
    ? fuentes.promedios.reduce((suma, fila) => suma + fila.promedio, 0) / fuentes.promedios.length
    : null
  const intereses = nombresIntereses(perfil.evaluaciones.at(-1)?.codigo_riasec ?? '')
  const observaciones = perfil.observaciones.filter((o) => anioLectivo(o.fecha) === ANIO_LECTIVO_DEMO).length
  const { alertas, prioridad } = alertasAutomaticas({ asistencia_pct: asistencia, promedios: fuentes.promedios, observacionesAnio: observaciones })

  return (
    <div className="space-y-6">
      <EnlaceVolver a="/dece/casos" texto="Casos" />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <p className="text-base font-semibold text-marca lg:text-lg">{estudiante.codigo} · {estudiante.curso} {estudiante.paralelo}</p>
          <Titulo nivel={1}>{estudiante.nombre_ficticio}</Titulo>
        </div>
        <div className="flex flex-wrap gap-2">
          {estudiante.necesidad_educativa !== 'ninguna' && <Etiqueta tono="aviso">NEE (necesidades educativas especiales): {estudiante.necesidad_educativa}</Etiqueta>}
        </div>
      </div>

      <IndicadoresPerfil codigo={codigo} indicadores={[
        { destino: 'asistencia', titulo: 'Asistencia', valor: asistencia === null ? 'Sin registros' : `${asistencia} %`, alerta: asistencia !== null && asistencia < 85 },
        { destino: 'notas', titulo: 'Promedio general', valor: promedio === null ? 'Sin notas' : `${promedio.toFixed(2)} sobre 10`, alerta: promedio !== null && promedio < 7 },
        { destino: 'intereses', titulo: 'Intereses actuales', valor: intereses.join(', ') || 'Sin actividad' },
        { destino: 'observaciones', titulo: 'Observaciones docentes (este año)', valor: String(observaciones) },
      ]} />

      <Tarjeta className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Titulo nivel={2}>Alertas automáticas</Titulo>
          {prioridad && <Etiqueta tono={prioridad === 'alta' ? 'alerta' : 'aviso'} tamano="md">Prioridad {prioridad}</Etiqueta>}
        </div>
        <p className="text-sm text-tinta-2">Calculadas con reglas fijas, sin IA: asistencia menor a 85 %, materias con promedio menor a 7 y observaciones docentes del año. Prioridad alta con dos o más factores; media con uno.</p>
        {alertas.length ? (
          <ul className="space-y-2">
            {alertas.map((alerta) => (
              <li key={alerta.tipo} className="rounded-xl border border-linea bg-fondo px-4 py-3 text-base font-semibold text-tinta">{alerta.texto}</li>
            ))}
          </ul>
        ) : <p className="text-base font-semibold text-exito">Sin alertas con los datos actuales.</p>}
      </Tarjeta>

      {!informe ? (
        <Tarjeta><p className="text-sm text-tinta-2">Este estudiante aún no completó su actividad de Orientación Vocacional y Profesional (OVP) de este año.</p></Tarjeta>
      ) : (
        <EditorInforme
          key={`${informe.id}-${informe.estado}-${informe.actualizado_en}`}
          informeId={informe.id}
          evaluacionId={informe.evaluacion_id}
          actualizadoEn={informe.actualizado_en}
          estado={informe.estado}
          inicial={leerContenido(informe.contenido)}
          ultimaIndicacion={informe.indicaciones}
          modelo={informe.modelo}
          error={informe.error}
          fuentes={fuentes}
          onGuardado={cargar}
        />
      )}
    </div>
  )
}
