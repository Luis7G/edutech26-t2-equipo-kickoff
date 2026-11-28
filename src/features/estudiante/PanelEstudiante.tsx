import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Cargando } from '../../components/ui'
import { supabase } from '../../lib/supabase'
import { leerContenido, type ContenidoInforme } from '../../types/informe'
import { Cuestionario } from '../cuestionario/Cuestionario'
import { Resultado } from '../cuestionario/Resultado'
import { claveProgreso, guardarProgreso, recuperarProgreso } from '../cuestionario/progreso'
import type { Puntaje, Respuestas } from '../cuestionario/puntaje'
import { Trayectoria, type EvaluacionResumen } from '../perfil/Trayectoria'
import { InformeEstudiante } from './InformeEstudiante'
import { InicioEstudiante } from './InicioEstudiante'
import { ReinicioActividad } from './ReinicioActividad'
import './portal.css'

const ANIO_ACTUAL = '2025-2026'
const COLUMNAS_EVALUACION = 'id, anio_lectivo, curso, codigo_riasec, puntajes, respuestas, sintetica'

const SECCIONES = [
  { id: 'inicio', nombre: 'Inicio', icono: 'm3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z' },
  { id: 'perfil', nombre: 'Mi perfil', icono: 'M20 21H4v-2a5 5 0 0 1 5-5h6a5 5 0 0 1 5 5z M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0z' },
  { id: 'informe', nombre: 'Mensaje de tu consejería', icono: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z M14 2v6h6 M8 13h8 M8 17h6' },
] as const

type Vista = (typeof SECCIONES)[number]['id'] | 'actividad'
type Evaluacion = EvaluacionResumen & { respuestas: Respuestas; sintetica: boolean }
type Datos = { curso: string; nombre: string; evaluaciones: Evaluacion[] }
type Informe = { version: string; contenido: ContenidoInforme }

function consultarEvaluaciones(codigo: string) {
  return supabase.from('evaluaciones').select(COLUMNAS_EVALUACION).eq('estudiante_codigo', codigo).order('anio_lectivo').order('creada_en')
}

function evaluacionActual(evaluaciones: Evaluacion[]) {
  return evaluaciones.findLast((e) => e.anio_lectivo === ANIO_ACTUAL && !e.sintetica)
}

function cursoLegible(curso: string) {
  return curso.replace(' EGB', ' de Educación General Básica').replace(' BGU', ' de Bachillerato General Unificado')
}

function informeVisto(clave: string, version: string, marcar = false) {
  try {
    if (marcar) localStorage.setItem(clave, version)
    return localStorage.getItem(clave) === version
  } catch {
    return false
  }
}

export function PanelEstudiante({ codigo }: { codigo: string }) {
  return <PortalEstudiante key={codigo} codigo={codigo} />
}

function PortalEstudiante({ codigo }: { codigo: string }) {
  const [parametros, setParametros] = useSearchParams()
  const [datos, setDatos] = useState<Datos>()
  const [error, setError] = useState(false)
  const [informe, setInforme] = useState<Informe | null>()
  const [errorInforme, setErrorInforme] = useState(false)
  const [reinicios, setReinicios] = useState(0)
  const escribiendo = useRef(false)
  const contenido = useRef<HTMLDivElement>(null)
  const solicitada = parametros.get('vista')
  const activa = datos && evaluacionActual(datos.evaluaciones)
  const vista: Vista = solicitada === 'actividad' && !activa ? 'actividad' :
    solicitada === 'perfil' || solicitada === 'informe' ? solicitada : 'inicio'
  const claveCuestionario = claveProgreso(codigo, ANIO_ACTUAL)
  const claveInforme = `brujula:informe-visto:v1:${codigo}`
  const informeNuevo = informe && vista !== 'informe' && !informeVisto(claveInforme, informe.version)

  useEffect(() => {
    const controlador = new AbortController()
    const senal = controlador.signal
    void Promise.all([
      supabase.from('estudiantes').select('curso, nombre_ficticio').eq('codigo', codigo).abortSignal(senal).single(),
      consultarEvaluaciones(codigo).abortSignal(senal),
    ]).then(([estudiante, evaluaciones]) => {
      if (senal.aborted) return
      if (estudiante.error || evaluaciones.error) {
        setError(true)
        return
      }
      setDatos({
        curso: estudiante.data.curso,
        nombre: estudiante.data.nombre_ficticio.trim().split(/\s+/)[0],
        evaluaciones: evaluaciones.data as Evaluacion[],
      })
    })
    return () => controlador.abort()
  }, [codigo])

  useEffect(() => {
    const controlador = new AbortController()
    let consultando = false

    async function actualizarInforme() {
      if (document.visibilityState === 'hidden' || consultando) return
      consultando = true
      try {
        const { data, error } = await supabase.from('informes')
          .select('id, aprobado_en, contenido').eq('estudiante_codigo', codigo).eq('estado', 'aprobado')
          .order('aprobado_en', { ascending: false, nullsFirst: false }).order('id').limit(1)
          .abortSignal(controlador.signal).maybeSingle()
        if (controlador.signal.aborted) return
        setErrorInforme(Boolean(error))
        if (!error) setInforme(data ? { version: `${data.id}:${data.aprobado_en ?? ''}`, contenido: leerContenido(data.contenido) } : null)
      } finally {
        consultando = false
      }
    }

    void actualizarInforme()
    const intervalo = window.setInterval(actualizarInforme, 30_000)
    window.addEventListener('focus', actualizarInforme)
    document.addEventListener('visibilitychange', actualizarInforme)
    return () => {
      controlador.abort()
      window.clearInterval(intervalo)
      window.removeEventListener('focus', actualizarInforme)
      document.removeEventListener('visibilitychange', actualizarInforme)
    }
  }, [codigo, reinicios])

  useEffect(() => {
    if (vista === 'informe' && informe) informeVisto(claveInforme, informe.version, true)
  }, [claveInforme, informe, vista])

  useEffect(() => {
    if (vista !== 'actividad') contenido.current?.focus({ preventScroll: true })
    window.scrollTo({ top: 0 })
  }, [vista])

  function abrir(destino: Vista, replace = false) {
    const siguiente = new URLSearchParams(parametros)
    if (destino === 'inicio') siguiente.delete('vista')
    else siguiente.set('vista', destino)
    setParametros(siguiente, { replace })
  }

  async function guardar(respuestas: Respuestas, puntaje: Puntaje) {
    if (!datos) throw new Error('Tu perfil todavía se está cargando.')
    if (escribiendo.current) throw new Error('Hay un cambio en curso. Espera e intenta otra vez.')
    escribiendo.current = true
    try {
      const { error } = await supabase.from('evaluaciones').insert({
        // La base recalcula puntajes, código, año y curso.
        estudiante_codigo: codigo, anio_lectivo: ANIO_ACTUAL, curso: datos.curso,
        respuestas, puntajes: puntaje.dimensiones, codigo_riasec: puntaje.codigo,
      })
      if (error && error.code !== '23505') throw new Error('No se pudo guardar tu cuestionario. Revisa tu conexión e intenta de nuevo.')

      const guardadas = await consultarEvaluaciones(codigo)
      const evaluaciones = guardadas.data as Evaluacion[] | null
      if (guardadas.error || !evaluaciones || !evaluacionActual(evaluaciones)) {
        throw new Error('Tus respuestas se guardaron. Intenta abrir tus resultados otra vez.')
      }
      setDatos({ ...datos, evaluaciones })
      abrir('perfil', true)
    } finally {
      escribiendo.current = false
    }
  }

  async function reiniciar() {
    if (escribiendo.current) throw new Error('Hay un cambio en curso. Espera e intenta otra vez.')
    escribiendo.current = true
    try {
      const { error } = await supabase.rpc('reiniciar_mi_actividad')
      if (error) throw new Error('No pudimos reiniciar la actividad. Intenta de nuevo en un momento.')

      guardarProgreso(claveCuestionario, null)
      setDatos((actuales) => actuales && {
        ...actuales,
        evaluaciones: actuales.evaluaciones.filter((e) => e.sintetica || e.anio_lectivo !== ANIO_ACTUAL),
      })
      setInforme(undefined)
      setErrorInforme(false)
      setReinicios((cantidad) => cantidad + 1)
      abrir('actividad', true)
      window.scrollTo({ top: 0 })
    } finally {
      escribiendo.current = false
    }
  }

  const controlReinicio = <ReinicioActividad guardada={Boolean(activa)} onReiniciar={reiniciar} />

  return (
    <div className="portal-estudiante">
      <nav className="portal-nav" aria-label="Portal del estudiante">
        {SECCIONES.map(({ id, nombre, icono }) => {
          const seleccionada = id === vista || (id === 'inicio' && vista === 'actividad')
          const nuevo = id === 'informe' && informeNuevo
          return (
            <button key={id} type="button" aria-current={seleccionada ? 'page' : undefined} onClick={() => abrir(id)}
              className="relative flex min-h-14 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl px-2 py-1.5 text-center text-xs leading-tight font-bold text-tinta-2 hover:bg-hundido aria-[current=page]:bg-marca-suave aria-[current=page]:text-marca-oscuro md:min-h-12 md:flex-row md:justify-start md:gap-2.5 md:px-3 md:text-left md:text-sm">
              <svg aria-hidden className="size-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={icono} /></svg>
              <span className={nuevo ? 'pr-1.5' : undefined}>{nombre}</span>
              {nuevo && <span className="absolute top-2 right-2 size-2 rounded-full bg-marca md:right-2.5"><span className="sr-only"> (nuevo)</span></span>}
            </button>
          )
        })}
      </nav>
      <div ref={contenido} tabIndex={-1} className="min-w-0">
        {error ? <p className="text-alerta" role="alert">No se pudo cargar tu perfil. Recarga la página para intentar de nuevo.</p> : !datos ? <Cargando /> : (
          <>
            {vista === 'inicio' && <InicioEstudiante nombre={datos.nombre} curso={cursoLegible(datos.curso)} completado={Boolean(activa)}
              respondidas={Object.keys(recuperarProgreso(claveCuestionario).respuestas).length}
              onActividad={() => abrir('actividad')} onPerfil={() => abrir('perfil')} />}
            {vista === 'actividad' && <Cuestionario key={reinicios} clave={claveCuestionario} onEnviar={guardar} reinicio={controlReinicio} />}
            {vista === 'perfil' && (
              <div className="space-y-6 sm:space-y-8">
                <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
                  <div>
                    <h1 className="text-3xl font-extrabold tracking-tight lg:text-5xl">Tu perfil vocacional</h1>
                    <p className="mt-2 max-w-5xl text-tinta-2">Conoce tus intereses y cómo han cambiado desde 8.º.</p>
                  </div>
                  {controlReinicio}
                </header>
                {activa ? (
                  <Resultado puntajes={activa.puntajes} codigo={activa.codigo_riasec} respuestas={activa.respuestas} />
                ) : (
                  <p className="rounded-(--radius-tarjeta) border border-linea bg-superficie p-5 text-tinta-2">Completa la actividad desde Inicio para descubrir tus intereses de este año.</p>
                )}
                <section className="space-y-4 rounded-(--radius-tarjeta) border border-linea bg-superficie p-5 shadow-(--shadow-suave) sm:p-8">
                  <div>
                    <h2 className="text-xl font-extrabold tracking-tight">Tus intereses año a año</h2>
                    <p className="mt-1 text-sm text-tinta-2">Compara tus puntajes por curso y año lectivo.</p>
                  </div>
                  <Trayectoria evaluaciones={datos.evaluaciones.map((e) => ({ ...e, curso: cursoLegible(e.curso) }))} grafico />
                </section>
              </div>
            )}
            {vista === 'informe' && <InformeEstudiante informe={informe?.contenido ?? null} cargando={informe === undefined && !errorInforme} error={errorInforme} />}
          </>
        )}
      </div>
    </div>
  )
}
