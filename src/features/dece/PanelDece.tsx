import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Cargando, Etiqueta, Tarjeta, Titulo } from '../../components/ui'
import { supabase } from '../../lib/supabase'
import { COLOR_DIMENSION } from '../cuestionario/colores'
import { DIMENSIONES, ORDEN_DIMENSIONES, type Dimension } from '../cuestionario/items'
import { ESTADO_UI } from './estados'
import { ordenarCola, type ItemCola } from './ordenCola'
import { agruparIntereses, type InteresCurso } from './resumen'

type Resumen = {
  anio_lectivo: string
  total_estudiantes: number
  por_curso: { curso: string; estudiantes: number; asistencia_baja: number; promedio_general: number; evaluados_anio: number; con_nee: number }[]
  intereses_por_curso: InteresCurso[]
  informes: { total: number; con_senales: number; por_revisar: number; aprobados: number }
}
type Caso = ItemCola & { id: string; estudiantes: { nombre_ficticio: string; curso: string } | null }

function saludo() {
  const h = new Date().getHours()
  return h < 12 ? 'Buenos días' : h < 19 ? 'Buenas tardes' : 'Buenas noches'
}

export function PanelDece() {
  const [resumen, setResumen] = useState<Resumen | null>(null)
  const [casos, setCasos] = useState<Caso[]>([])
  const [error, setError] = useState(false)
  const [dimension, setDimension] = useState<Dimension | null>(null)
  const reducir = useReducedMotion()

  useEffect(() => {
    let vigente = true
    async function cargar() {
      const [r, c] = await Promise.all([
        supabase.rpc('resumen_dece'),
        supabase.from('informes').select('id, estudiante_codigo, estado, tiene_senales, actualizado_en, estudiantes(nombre_ficticio, curso)'),
      ])
      if (!vigente) return
      if (r.error) { setError(true); return }
      setResumen(r.data as Resumen)
      setCasos(ordenarCola((c.data ?? []) as unknown as Caso[]))
    }
    cargar()
    const t = setInterval(cargar, 10000)
    return () => { vigente = false; clearInterval(t) }
  }, [])

  if (error) return <p role="alert" className="text-alerta">No se pudo cargar el panel. Revisa tu conexión.</p>
  if (!resumen) return <Cargando texto="Preparando tu panel…" />

  const enSeguimiento = resumen.por_curso.reduce((s, c) => s + c.asistencia_baja, 0)
  const intereses = agruparIntereses(resumen.intereses_por_curso, resumen.por_curso.map((c) => c.curso))
  const prioridad = casos.filter((c) => c.estado !== 'aprobado').slice(0, 6)

  const indicadores = [
    { valor: resumen.informes.con_senales, texto: 'casos con señales para conversar', tono: 'alerta' as const },
    { valor: resumen.informes.por_revisar, texto: 'informes esperan tu revisión', tono: 'marca' as const },
    { valor: resumen.informes.aprobados, texto: 'informes aprobados este año', tono: 'exito' as const },
    { valor: enSeguimiento, texto: 'estudiantes con asistencia menor al 85 %', tono: 'aviso' as const },
  ]
  const TONO = {
    alerta: 'from-alerta-suave to-superficie text-alerta',
    marca: 'from-marca-suave to-superficie text-marca-oscuro',
    exito: 'from-exito-suave to-superficie text-exito',
    aviso: 'from-aviso-suave to-superficie text-aviso',
  }

  return (
    <div className="space-y-8">
      <header className="space-y-2">
        <p className="text-base font-semibold text-marca lg:text-lg">Año lectivo {resumen.anio_lectivo} · {resumen.total_estudiantes} estudiantes</p>
        <h1 className="text-4xl font-extrabold tracking-tight lg:text-5xl">{saludo()}, equipo DECE</h1>
      </header>

      <dl className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {indicadores.map((k, i) => (
          <motion.div key={k.texto}
            initial={reducir ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.04, duration: 0.25 }}
            className={`flex flex-col-reverse rounded-(--radius-tarjeta) bg-linear-to-br p-6 ring-1 ring-linea/70 ${TONO[k.tono]}`}
          >
            <dt className="mt-2 font-medium text-tinta-2">{k.texto}</dt>
            <dd className="text-5xl font-extrabold tabular-nums tracking-tight">{k.valor}</dd>
          </motion.div>
        ))}
      </dl>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <Tarjeta className="space-y-5">
          <div className="space-y-1">
            <Titulo>Intereses predominantes por curso</Titulo>
            <p className="text-sm text-tinta-2">Interés principal de cada actividad registrada en el modelo de Holland (RIASEC).</p>
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Filtrar por interés">
            {ORDEN_DIMENSIONES.map((d) => (
              <button key={d} type="button" aria-pressed={dimension === d}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-linea px-3 text-sm font-semibold hover:bg-hundido aria-pressed:border-marca aria-pressed:bg-marca-suave aria-pressed:text-marca-oscuro"
                onClick={() => setDimension(dimension === d ? null : d)}>
                <span className="size-3 rounded-sm" style={{ background: COLOR_DIMENSION[d] }} aria-hidden />
                {DIMENSIONES[d].nombre}
              </button>
            ))}
            <button type="button" aria-pressed={dimension === null} onClick={() => setDimension(null)}
              className="min-h-11 rounded-lg border border-linea px-3 text-sm font-semibold hover:bg-hundido aria-pressed:border-marca aria-pressed:bg-marca-suave">
              Ver todas
            </button>
          </div>
          {intereses.length === 0 && <p className="text-sm text-tinta-2">Aún no hay actividades registradas.</p>}
          <ul className="space-y-4" aria-label="Distribución por curso">
            {intereses.map((fila) => {
              const parte = fila.partes.find((p) => p.dimension === dimension)
              const partes = dimension ? fila.partes.filter((p) => p.dimension === dimension) : fila.partes
              return (
                <li key={fila.curso} className="space-y-1.5 text-sm">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <span className="font-semibold">{fila.curso}</span>
                    <span className="tabular-nums text-tinta-2">{dimension ? `${parte?.total ?? 0} de ${fila.total} actividades (${parte?.porcentaje ?? 0} %)` : `${fila.total} ${fila.total === 1 ? 'actividad' : 'actividades'}`}</span>
                  </div>
                  <div className="flex h-5 overflow-hidden rounded-md bg-hundido" role="img"
                    aria-label={dimension ? `${DIMENSIONES[dimension].nombre}: ${parte?.porcentaje ?? 0} %` : partes.map((p) => `${DIMENSIONES[p.dimension].nombre}: ${p.porcentaje} %`).join(', ')}>
                    {partes.map((p) => (
                      <div key={p.dimension} title={`${DIMENSIONES[p.dimension].nombre}: ${p.total} (${p.porcentaje} %)`}
                        style={{ width: `${p.total / fila.total * 100}%`, background: COLOR_DIMENSION[p.dimension] }} />
                    ))}
                  </div>
                </li>
              )
            })}
          </ul>
        </Tarjeta>

        <Tarjeta className="space-y-4">
          <div className="flex items-baseline justify-between">
            <Titulo>Prioridad de hoy</Titulo>
            <Link to="/dece/casos" className="inline-flex min-h-10 shrink-0 items-center rounded-xl border border-linea px-4 text-sm font-semibold text-marca-oscuro hover:bg-marca-suave">Ver todos</Link>
          </div>
          {prioridad.length === 0 ? (
            <p className="rounded-xl bg-hundido p-4 text-sm text-tinta-2">No hay informes pendientes. ¡Todo al día!</p>
          ) : (
            <ul className="divide-y divide-linea">
              {prioridad.map((c) => (
                <li key={c.id}>
                  <Link to={`/dece/${c.estudiante_codigo}`} className="flex items-center gap-3 py-3 hover:bg-hundido/50">
                    <span className={`grid size-10 shrink-0 place-items-center rounded-full text-sm font-bold ${c.tiene_senales ? 'bg-alerta-suave text-alerta' : 'bg-marca-suave text-marca-oscuro'}`} aria-hidden>
                      {(c.estudiantes?.nombre_ficticio ?? '?').slice(0, 1)}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold">{c.estudiantes?.nombre_ficticio}</span>
                      <span className="block text-xs text-tinta-3">{c.estudiante_codigo} · {c.estudiantes?.curso}</span>
                    </span>
                    {c.tiene_senales ? <Etiqueta tono="alerta">Conversar pronto</Etiqueta> : <Etiqueta tono={ESTADO_UI[c.estado].tono}>{ESTADO_UI[c.estado].texto}</Etiqueta>}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Tarjeta>
      </div>

      <Tarjeta className="space-y-5">
        <div>
          <Titulo>Panorama por curso</Titulo>
          <p className="text-sm text-tinta-2">Compara la participación en Orientación Vocacional y Profesional (OVP), las notas y la asistencia de cada curso.</p>
        </div>
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Tabla de panorama por curso">
          <table className="w-full min-w-xl text-sm">
            <thead>
              <tr className="text-left text-sm font-bold text-tinta-2">
                <th className="py-2 pr-4">Curso</th>
                <th className="py-2 pr-4">Actividad OVP {resumen.anio_lectivo} <span className="block font-normal">(estudiantes que la completaron)</span></th>
                <th className="py-2 pr-4 text-right">Promedio (sobre 10)</th>
                <th className="py-2 pr-4 text-right">Asistencia (menor a 85 %)</th>
                <th className="py-2 text-right">NEE (necesidades educativas especiales)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-linea">
              {resumen.por_curso.map((c) => {
                const pct = c.estudiantes ? Math.round((c.evaluados_anio / c.estudiantes) * 100) : 0
                return (
                  <tr key={c.curso}>
                    <td className="py-3 pr-4 font-semibold">{c.curso}</td>
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-3">
                        <div className="h-2.5 w-24 shrink-0 overflow-hidden rounded-full bg-hundido" role="meter" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`Participación ${c.curso}`}>
                          <div className="h-full rounded-full bg-marca" style={{ width: `${pct}%` }} />
                        </div>
                        <span className="tabular-nums text-tinta-2">{c.evaluados_anio} de {c.estudiantes} estudiantes</span>
                      </div>
                    </td>
                    <td className={`py-3 pr-4 text-right tabular-nums ${c.promedio_general < 7 ? 'font-bold text-alerta' : ''}`}>{c.promedio_general.toFixed(2)}</td>
                    <td className={`py-3 pr-4 text-right tabular-nums ${c.asistencia_baja > 0 ? 'font-bold text-aviso' : 'text-tinta-2'}`}>{c.asistencia_baja}</td>
                    <td className="py-3 text-right tabular-nums text-tinta-2">{c.con_nee}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Tarjeta>
    </div>
  )
}
