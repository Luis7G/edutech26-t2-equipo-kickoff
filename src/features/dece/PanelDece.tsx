import { motion, useReducedMotion } from 'motion/react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Cargando, Etiqueta, Tarjeta, Titulo } from '../../components/ui'
import { supabase } from '../../lib/supabase'
import { COLOR_DIMENSION, EMOJI_DIMENSION } from '../cuestionario/colores'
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
    { valor: resumen.informes.con_senales, texto: 'casos con señales para conversar', tono: 'alerta' as const, a: '/dece/casos' },
    { valor: resumen.informes.por_revisar, texto: 'informes esperan tu revisión', tono: 'marca' as const, a: '/dece/casos' },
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
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-sm font-semibold text-marca">Año lectivo {resumen.anio_lectivo} · {resumen.total_estudiantes} estudiantes</p>
          <Titulo nivel={1}>{saludo()}, equipo DECE</Titulo>
          <p className="text-tinta-2">Esto es lo que necesita tu atención hoy.</p>
        </div>
        <Link to="/dece/casos" className="inline-flex min-h-11 items-center gap-2 rounded-full bg-marca px-5 font-semibold text-white shadow-[0_8px_20px_-8px_var(--color-marca)] hover:bg-marca-oscuro">
          Revisar casos <span aria-hidden>→</span>
        </Link>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {indicadores.map((k, i) => {
          const contenido = (
            <motion.div
              initial={reducir ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.06, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
              className={`h-full rounded-(--radius-tarjeta) bg-linear-to-br p-6 shadow-(--shadow-suave) ring-1 ring-linea/70 ${TONO[k.tono]}`}
            >
              <p className="text-5xl font-extrabold tabular-nums tracking-[-0.015em]">{k.valor}</p>
              <p className="mt-2 font-medium text-tinta-2">{k.texto}</p>
            </motion.div>
          )
          return k.a ? <Link key={k.texto} to={k.a} className="block transition hover:-translate-y-0.5">{contenido}</Link> : <div key={k.texto}>{contenido}</div>
        })}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.35fr_1fr]">
        <Tarjeta className="space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <Titulo>Intereses predominantes por curso</Titulo>
              <p className="text-sm text-tinta-2">Dimensión RIASEC principal de cada actividad registrada, de 8.º EGB a 3.º BGU.</p>
            </div>
          </div>
          <ul className="space-y-3">
            {intereses.map((fila) => (
              <li key={fila.curso} className="grid grid-cols-[5.5rem_1fr_2.5rem] items-center gap-3 text-sm">
                <span className="font-semibold">{fila.curso}</span>
                <div className="flex h-7 overflow-hidden rounded-lg bg-hundido" role="img" aria-label={`${fila.curso}: ${fila.partes.map((p) => `${DIMENSIONES[p.dimension].nombre} ${p.porcentaje} %`).join(', ')}`}>
                  {fila.partes.map((p) => (
                    <motion.div
                      key={p.dimension}
                      title={`${DIMENSIONES[p.dimension].nombre}: ${p.porcentaje} %`}
                      className="h-full first:rounded-l-lg last:rounded-r-lg"
                      style={{ background: COLOR_DIMENSION[p.dimension] }}
                      initial={reducir ? false : { width: 0 }}
                      animate={{ width: `${p.porcentaje}%` }}
                      transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                    />
                  ))}
                </div>
                <span className="text-right tabular-nums text-tinta-3">{fila.total}</span>
              </li>
            ))}
          </ul>
          <ul className="flex flex-wrap gap-x-5 gap-y-2 border-t border-linea pt-4 text-sm" aria-label="Leyenda">
            {ORDEN_DIMENSIONES.map((d: Dimension) => (
              <li key={d} className="flex items-center gap-2">
                <span className="size-3 rounded-sm" style={{ background: COLOR_DIMENSION[d] }} aria-hidden />
                <span aria-hidden>{EMOJI_DIMENSION[d]}</span> {DIMENSIONES[d].nombre}
              </li>
            ))}
          </ul>
        </Tarjeta>

        <Tarjeta className="space-y-4">
          <div className="flex items-baseline justify-between">
            <Titulo>Prioridad de hoy</Titulo>
            <Link to="/dece/casos" className="text-sm font-semibold text-marca hover:underline">Ver todos</Link>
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
          <p className="text-sm text-tinta-2">Participación en la actividad OVP de este año, rendimiento y asistencia, integrados desde el sistema académico.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-xl text-sm">
            <thead>
              <tr className="text-left text-xs font-bold uppercase tracking-wider text-tinta-3">
                <th className="py-2 pr-4">Curso</th>
                <th className="py-2 pr-4">Actividad OVP {resumen.anio_lectivo}</th>
                <th className="py-2 pr-4 text-right">Promedio</th>
                <th className="py-2 pr-4 text-right">Asistencia &lt; 85 %</th>
                <th className="py-2 text-right">Con NEE registrada</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-linea">
              {resumen.por_curso.map((c) => {
                const pct = Math.round((c.evaluados_anio / c.estudiantes) * 100)
                return (
                  <tr key={c.curso}>
                    <td className="py-3 pr-4 font-semibold">{c.curso}</td>
                    <td className="py-3 pr-4">
                      <div className="flex items-center gap-3">
                        <div className="h-2.5 w-40 overflow-hidden rounded-full bg-hundido" role="meter" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`Participación ${c.curso}`}>
                          <div className="h-full rounded-full bg-marca" style={{ width: `${Math.max(pct, 2)}%` }} />
                        </div>
                        <span className="tabular-nums text-tinta-2">{c.evaluados_anio}/{c.estudiantes}</span>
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
