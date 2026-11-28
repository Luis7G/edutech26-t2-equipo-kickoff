import { Fragment, useState } from 'react'
import { Tarjeta, Titulo } from '../../components/ui'
import { porcentajeAsistencia, promediosPorMateria } from '../perfil/metricas'
import { Trayectoria, type EvaluacionResumen } from '../perfil/Trayectoria'
import { ANIO_LECTIVO_DEMO, ESTADOS_ASISTENCIA, PERIODOS, anioLectivo, distribuirAsistencia, mesesEntre, nombresIntereses, notasPorPeriodo, semanasLaborables, type NotaParcial, type RegistroAsistencia } from './detallesPerfil'
import { etiquetaDocente, type FuentesEvidencia } from './evidencias'

const estiloEstado = {
  presente: 'border-exito/25 bg-exito-suave text-exito',
  atraso: 'border-aviso/25 bg-aviso-suave text-aviso',
  falta_justificada: 'border-marca/25 bg-marca-suave text-marca-oscuro',
  falta_injustificada: 'border-alerta/25 bg-alerta-suave text-alerta',
} as const
const estados = Object.keys(ESTADOS_ASISTENCIA) as RegistroAsistencia['estado'][]
const formatoMes = new Intl.DateTimeFormat('es-EC', { month: 'long', year: 'numeric', timeZone: 'UTC' })
const formatoDia = new Intl.DateTimeFormat('es-EC', { dateStyle: 'long', timeZone: 'UTC' })

function Totales({ titulo, registros }: { titulo: string; registros: RegistroAsistencia[] }) {
  const porcentaje = porcentajeAsistencia(registros)
  return (
    <div className="rounded-xl border border-linea bg-superficie p-4">
      <Titulo>{titulo}</Titulo>
      <p className="my-2 font-semibold">{porcentaje === null ? 'Sin registros' : `${porcentaje} % de asistencia · ${registros.length} días registrados`}</p>
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
        {distribuirAsistencia(registros).map(({ etiqueta, total }) => (
          <div key={etiqueta} className="flex flex-wrap items-baseline gap-x-2"><dt className="text-tinta-2">{etiqueta}</dt><dd className="font-bold tabular-nums">{total}</dd></div>
        ))}
      </dl>
    </div>
  )
}

export function PaginaAsistencia({ registros }: { registros: RegistroAsistencia[] }) {
  const meses = mesesEntre(registros)
  const [elegido, setElegido] = useState('')
  const mes = elegido || meses.at(-1)
  if (!mes) return <Tarjeta>No hay registros de asistencia para este estudiante.</Tarjeta>

  const datosMes = registros.filter((r) => r.fecha.startsWith(mes))
  const anio = anioLectivo(mes)
  const datosAnio = registros.filter((r) => anioLectivo(r.fecha) === anio)
  const porFecha = new Map(datosMes.map((r) => [r.fecha, r.estado]))
  const etiquetaMes = (valor: string) => formatoMes.format(new Date(`${valor}-01T00:00:00Z`))

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <Tarjeta className="min-w-0 space-y-4 p-4 sm:p-6">
        <label className="flex flex-wrap items-center gap-3 font-semibold">
          Mes de asistencia
          <select value={mes} onChange={(e) => setElegido(e.target.value)} className="min-h-11 rounded-xl border border-linea bg-superficie px-3">
            {meses.map((valor) => <option key={valor} value={valor}>{etiquetaMes(valor)}</option>)}
          </select>
        </label>
        <table className="w-full table-fixed border-separate border-spacing-1 text-center sm:border-spacing-2">
          <caption className="sr-only">Calendario de asistencia de {etiquetaMes(mes)}</caption>
          <thead><tr>
            {['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'].map((dia) => (
              <th scope="col" key={dia} className="py-1 text-sm text-tinta-2"><span className="sr-only">{dia}</span><span aria-hidden>{dia.slice(0, 3)}</span></th>
            ))}
          </tr></thead>
          <tbody>
            {semanasLaborables(mes).map((semana, i) => (
              <tr key={i}>
                {semana.map((fecha, j) => {
                  if (!fecha) return <td key={j} />
                  const estado = porFecha.get(fecha)
                  const etiqueta = estado ? ESTADOS_ASISTENCIA[estado] : 'Sin registro'
                  const detalle = `${formatoDia.format(new Date(`${fecha}T00:00:00Z`))} · ${etiqueta}`
                  return (
                    <td key={fecha} className={`h-12 rounded-lg border text-sm font-bold tabular-nums sm:h-16 ${estado ? estiloEstado[estado] : 'border-linea bg-fondo text-tinta-2'}`} aria-label={detalle} title={detalle}>
                      <time dateTime={fecha}>{Number(fecha.slice(8))}</time>
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <ul className="flex flex-wrap gap-2 text-sm" aria-label="Estados de asistencia">
          {estados.map((estado) => <li key={estado} className={`rounded-lg border px-2.5 py-1 ${estiloEstado[estado]}`}>{ESTADOS_ASISTENCIA[estado]}</li>)}
          <li className="rounded-lg border border-linea bg-fondo px-2.5 py-1">Sin registro</li>
        </ul>
      </Tarjeta>
      <aside className="space-y-3">
        <Totales titulo="Totales del mes" registros={datosMes} />
        <Totales titulo={`Año lectivo ${anio}`} registros={datosAnio} />
      </aside>
    </div>
  )
}

export function PaginaNotas({ notas }: { notas: NotaParcial[] }) {
  const promedios = promediosPorMateria(notas)
  if (!promedios.length) return <Tarjeta>No hay notas en el año lectivo {ANIO_LECTIVO_DEMO}.</Tarjeta>
  return (
    <Tarjeta className="min-w-0 space-y-4">
      <p className="text-tinta-2">Año lectivo {ANIO_LECTIVO_DEMO} · Calificaciones sobre 10. Se destacan las materias con promedio menor a 7.</p>
      <p className="text-sm text-tinta-2 lg:hidden">Desliza la tabla para ver el segundo quimestre y los promedios.</p>
      <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Tabla de notas por parcial">
        <table className="w-full min-w-[53rem] text-sm">
          <thead className="border-b border-linea text-tinta-2">
            <tr>
              <th scope="col" rowSpan={2} className="sticky left-0 bg-superficie pr-3 text-left">Materia</th>
              <th scope="colgroup" colSpan={4} className="text-center">Primer quimestre</th>
              <th scope="colgroup" colSpan={4} className="text-center">Segundo quimestre</th>
              <th scope="col" rowSpan={2} className="px-2">Promedio</th>
              <th scope="col" rowSpan={2} className="pl-3 text-left">Evolución</th>
            </tr>
            <tr>{[1, 2].map((quimestre) => (
              <Fragment key={quimestre}>
                {PERIODOS.filter((p) => p.quimestre === quimestre).map(({ parcial }) => <th scope="col" key={parcial} className="px-1 py-2 text-center">Parcial {parcial}</th>)}
                <th scope="col" className="border-l border-linea px-1 py-2 text-center">Prom. quimestre</th>
              </Fragment>
            ))}</tr>
          </thead>
          <tbody className="divide-y divide-linea">
            {promedios.map(({ materia, promedio }) => {
              const valores = notasPorPeriodo(notas.filter((n) => n.materia === materia))
              const grupos = [valores.slice(0, 3), valores.slice(3)]
              return (
                <tr key={materia} className={promedio < 7 ? 'bg-alerta-suave' : ''}>
                  <th scope="row" className={`sticky left-0 py-3 pr-3 text-left font-semibold ${promedio < 7 ? 'bg-alerta-suave' : 'bg-superficie'}`}>{materia}</th>
                  {grupos.map((grupo, i) => {
                    const registradas = grupo.filter((nota) => nota !== null)
                    const media = registradas.length ? registradas.reduce((suma, nota) => suma + nota, 0) / registradas.length : null
                    return (
                      <Fragment key={i}>
                        {grupo.map((nota, j) => <td key={j} className="px-1 text-center tabular-nums">{nota === null ? '—' : nota.toFixed(2)}</td>)}
                        <td className="border-l border-linea px-1 text-center font-semibold tabular-nums">{media === null ? '—' : media.toFixed(2)}</td>
                      </Fragment>
                    )
                  })}
                  <td className={`px-2 text-center font-bold tabular-nums ${promedio < 7 ? 'text-alerta' : ''}`}>{promedio.toFixed(2)}</td>
                  <td className="pl-3">
                    <div className="flex h-8 min-w-16 items-end gap-1 border-b border-linea" aria-hidden>
                      {valores.map((nota, i) => <span key={i} className={`w-1/6 rounded-t-sm ${nota !== null && nota < 7 ? 'bg-alerta' : 'bg-marca'}`} style={{ height: `${(nota ?? 0) * 10}%` }} />)}
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </Tarjeta>
  )
}

export function PaginaIntereses({ evaluaciones }: { evaluaciones: EvaluacionResumen[] }) {
  const nombres = nombresIntereses(evaluaciones.at(-1)?.codigo_riasec ?? '')
  return (
    <div className="space-y-5">
      {nombres.length > 0 && (
        <Tarjeta className="space-y-2">
          <Titulo>Tres intereses principales</Titulo>
          <p className="text-xl font-bold text-marca-oscuro">{nombres.join(', ')}</p>
        </Tarjeta>
      )}
      <Tarjeta className="space-y-4">
        <Titulo>Trayectoria por año lectivo</Titulo>
        <p className="text-tinta-2">El modelo de Holland (RIASEC) agrupa los intereses en seis dimensiones. Cada barra muestra el puntaje sobre 100.</p>
        <Trayectoria evaluaciones={evaluaciones} grafico />
      </Tarjeta>
    </div>
  )
}

type Observacion = FuentesEvidencia['observaciones'][number] & { fecha: string }

export function PaginaObservaciones({ observaciones, fuentes }: { observaciones: Observacion[]; fuentes: FuentesEvidencia }) {
  const [anio, setAnio] = useState('')
  const [docente, setDocente] = useState('')
  const anios = Array.from(new Set(observaciones.map((o) => anioLectivo(o.fecha)))).sort().reverse()
  const docentes = Array.from(new Set(observaciones.map((o) => o.docente_codigo))).sort()
  const visibles = observaciones.filter((o) => (!anio || anioLectivo(o.fecha) === anio) && (!docente || docente === o.docente_codigo))

  return (
    <div className="space-y-4">
      <Tarjeta className="grid gap-4 sm:grid-cols-2">
        <label className="grid gap-1 font-semibold">Año lectivo
          <CampoSelect value={anio} cambiar={setAnio}>
            <option value="">Todos los años</option>
            {anios.map((valor) => <option key={valor}>{valor}</option>)}
          </CampoSelect>
        </label>
        <label className="grid gap-1 font-semibold">Docente
          <CampoSelect value={docente} cambiar={setDocente}>
            <option value="">Todos los docentes</option>
            {docentes.map((valor) => <option key={valor} value={valor}>{etiquetaDocente(valor, fuentes)}</option>)}
          </CampoSelect>
        </label>
      </Tarjeta>
      {!visibles.length && <Tarjeta>{observaciones.length ? 'No hay observaciones con estos filtros.' : 'Aún no hay observaciones docentes para este estudiante.'}</Tarjeta>}
      <ul className="grid gap-3 md:grid-cols-2">
        {visibles.toReversed().map((o) => (
          <li key={o.id} className="space-y-2 rounded-xl border border-linea bg-superficie p-4">
            <h2 className="text-sm font-semibold text-tinta-2"><time dateTime={o.fecha}>{formatoDia.format(new Date(`${o.fecha}T00:00:00Z`))}</time> · {etiquetaDocente(o.docente_codigo, fuentes)}</h2>
            <p className="text-lg whitespace-pre-wrap break-words">{o.texto}</p>
          </li>
        ))}
      </ul>
    </div>
  )
}

function CampoSelect({ value, cambiar, children }: { value: string; cambiar: (valor: string) => void; children: React.ReactNode }) {
  return <select value={value} onChange={(e) => cambiar(e.target.value)} className="min-h-11 min-w-0 rounded-xl border border-linea bg-superficie px-3 font-normal">{children}</select>
}
