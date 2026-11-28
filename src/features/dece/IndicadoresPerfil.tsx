import { useState, type ReactNode } from 'react'
import { Tarjeta } from '../../components/ui'
import { Trayectoria, type EvaluacionResumen } from '../perfil/Trayectoria'
import { distribuirAsistencia, nombresIntereses } from './detallesPerfil'
import { etiquetaDocente, type FuentesEvidencia } from './evidencias'

type Props = {
  asistencia: { estado: string }[]
  fuentes: FuentesEvidencia
  evaluaciones: EvaluacionResumen[]
  observaciones: (FuentesEvidencia['observaciones'][number] & { fecha: string })[]
}

function Medida({ etiqueta, texto, valor, maximo, alerta = false }: { etiqueta: string; texto: string; valor: number; maximo: number; alerta?: boolean }) {
  return (
    <li>
      <div className="mb-1.5 flex flex-wrap justify-between gap-x-3">
        <span className="font-semibold">{etiqueta}</span>
        <span className={`font-semibold tabular-nums ${alerta ? 'text-alerta' : 'text-tinta-2'}`}>{texto}</span>
      </div>
      <div aria-hidden className="h-2.5 overflow-hidden rounded-full bg-hundido">
        <div className={`h-full rounded-full ${alerta ? 'bg-alerta' : 'bg-marca'}`} style={{ width: `${valor / maximo * 100}%` }} />
      </div>
    </li>
  )
}

export function IndicadoresPerfil({ asistencia, fuentes, evaluaciones, observaciones }: Props) {
  const [abierto, setAbierto] = useState<string | null>(null)
  const promedio = fuentes.promedios.length
    ? fuentes.promedios.reduce((suma, fila) => suma + fila.promedio, 0) / fuentes.promedios.length
    : null
  const intereses = nombresIntereses(evaluaciones.at(-1)?.codigo_riasec ?? '')
  const contenido: { id: string; titulo: string; valor: string; alerta?: boolean; detalle: ReactNode }[] = [
    {
      id: 'asistencia', titulo: 'Asistencia',
      valor: fuentes.asistencia_pct === null ? 'Sin registros' : `${fuentes.asistencia_pct} %`,
      alerta: fuentes.asistencia_pct !== null && fuentes.asistencia_pct < 85,
      detalle: asistencia.length ? (
        <>
          <p className="text-4xl font-extrabold tabular-nums">{fuentes.asistencia_pct} %</p>
          <p className="mb-5 text-sm text-tinta-2">Días con presencia o atraso, de {asistencia.length} días registrados.</p>
          <ul className="grid gap-4 md:grid-cols-2">
            {distribuirAsistencia(asistencia).map((fila) => <Medida key={fila.etiqueta} etiqueta={fila.etiqueta} texto={`${fila.total} días`} valor={fila.porcentaje} maximo={100} />)}
          </ul>
        </>
      ) : <p>No hay registros de asistencia.</p>,
    },
    {
      id: 'promedio', titulo: 'Promedio general',
      valor: promedio === null ? 'Sin notas' : `${promedio.toFixed(2)} sobre 10`,
      alerta: promedio !== null && promedio < 7,
      detalle: fuentes.promedios.length ? (
        <ul className="grid gap-4 md:grid-cols-2">
          {fuentes.promedios.map(({ materia, promedio }) => <Medida key={materia} etiqueta={materia} texto={`${promedio.toFixed(2)} sobre 10`} valor={promedio} maximo={10} alerta={promedio < 7} />)}
        </ul>
      ) : <p>No hay notas registradas este año.</p>,
    },
    {
      id: 'intereses', titulo: 'Intereses actuales', valor: intereses.join(', ') || 'Sin actividad',
      detalle: (
        <div className="space-y-4">
          {intereses.length > 0 && <p className="font-bold">{intereses.join(', ')}</p>}
          <p className="text-sm text-tinta-2">El modelo de Holland (RIASEC) agrupa los intereses en seis dimensiones. La trayectoria muestra el puntaje de cada dimensión por año.</p>
          <Trayectoria evaluaciones={evaluaciones} grafico />
        </div>
      ),
    },
    {
      id: 'observaciones', titulo: 'Observaciones docentes', valor: String(observaciones.length),
      detalle: observaciones.length ? (
        <ul className="grid gap-3 md:grid-cols-2">
          {observaciones.map((o) => (
            <li key={o.id} className="space-y-2 rounded-xl border border-linea p-4">
              <h3 className="text-sm font-semibold text-tinta-2"><time dateTime={o.fecha}>{o.fecha}</time> · {etiquetaDocente(o.docente_codigo, fuentes)}</h3>
              <p className="text-lg break-words">{o.texto}</p>
            </li>
          ))}
        </ul>
      ) : <p>No hay observaciones docentes para este estudiante.</p>,
    },
  ]

  const activo = contenido.find((fila) => fila.id === abierto)
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {contenido.map((fila) => (
          <button key={fila.id} id={`indicador-${fila.id}`} type="button" aria-expanded={abierto === fila.id}
            aria-controls={`detalle-${fila.id}`} onClick={() => setAbierto(abierto === fila.id ? null : fila.id)}
            className="min-w-0 cursor-pointer rounded-2xl border border-linea bg-superficie p-3 text-left hover:border-marca aria-expanded:border-marca aria-expanded:bg-marca-suave sm:p-4"
          >
            <span className="flex items-start justify-between gap-2 text-sm font-bold text-tinta-2">
              {fila.titulo}
              <svg aria-hidden width="20" height="20" className={`shrink-0 text-marca ${abierto === fila.id ? 'rotate-180' : ''}`} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7">
                <path d="m5 8 5 5 5-5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
            <span className={`mt-2 block font-extrabold tabular-nums ${fila.alerta ? 'text-alerta' : ''} ${fila.id === 'intereses' ? 'text-sm lg:text-base' : 'text-lg sm:text-2xl'}`}>{fila.valor}</span>
          </button>
        ))}
      </div>
      {contenido.map((fila) => (
        <div key={fila.id} id={`detalle-${fila.id}`} role="region" aria-labelledby={`indicador-${fila.id}`} hidden={fila !== activo}>
          {fila === activo && <Tarjeta className="space-y-2">{fila.detalle}</Tarjeta>}
        </div>
      ))}
    </div>
  )
}
