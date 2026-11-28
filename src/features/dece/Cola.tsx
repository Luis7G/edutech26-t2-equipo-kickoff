import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Campo, Cargando, Etiqueta, Tarjeta, Titulo } from '../../components/ui'
import { supabase } from '../../lib/supabase'
import { ESTADO_UI } from './estados'
import { ordenarCola, type ItemCola } from './ordenCola'

const ANIO_ACTUAL = '2025-2026'

type Fila = ItemCola & { id: string; estudiantes: { nombre_ficticio: string; curso: string; paralelo: string; necesidad_educativa: string } | null }

const FILTROS = [
  { id: 'todos', texto: 'Todos' },
  { id: 'senales', texto: 'Con señales' },
  { id: 'revisar', texto: 'Por revisar' },
  { id: 'aprobados', texto: 'Aprobados' },
] as const
type Filtro = (typeof FILTROS)[number]['id']

function cumple(f: Fila, filtro: Filtro) {
  if (filtro === 'senales') return f.tiene_senales && f.estado !== 'aprobado'
  if (filtro === 'revisar') return f.estado !== 'aprobado'
  if (filtro === 'aprobados') return f.estado === 'aprobado'
  return true
}

export function Cola() {
  const [filas, setFilas] = useState<Fila[] | null>(null)
  const [filtro, setFiltro] = useState<Filtro>('todos')
  const [busqueda, setBusqueda] = useState('')

  useEffect(() => {
    let vigente = true
    async function cargar() {
      const { data } = await supabase.from('informes')
        .select('id, estudiante_codigo, estado, tiene_senales, actualizado_en, estudiantes(nombre_ficticio, curso, paralelo, necesidad_educativa), evaluaciones!inner(anio_lectivo)')
        .eq('evaluaciones.anio_lectivo', ANIO_ACTUAL)
      if (vigente && data) setFilas(ordenarCola(data as unknown as Fila[]))
    }
    cargar()
    const t = setInterval(cargar, 5000)
    return () => { vigente = false; clearInterval(t) }
  }, [])

  const visibles = useMemo(() => {
    const q = busqueda.trim().toLowerCase()
    return (filas ?? []).filter((f) => cumple(f, filtro) && (!q || f.estudiante_codigo.toLowerCase().includes(q) || (f.estudiantes?.nombre_ficticio ?? '').toLowerCase().includes(q)))
  }, [filas, filtro, busqueda])

  if (!filas) return <Cargando />

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1">
          <p className="text-base font-semibold text-marca lg:text-lg">Año lectivo {ANIO_ACTUAL}</p>
          <Titulo nivel={1}>Casos para acompañar</Titulo>
          <p className="text-tinta-2">La lista muestra primero los casos con señales para conversar, seguidos de los informes por revisar.</p>
        </div>
        <div className="w-full max-w-sm">
          <Campo type="search" placeholder="Buscar por nombre o código" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} aria-label="Buscar caso" />
        </div>
      </header>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filtrar casos">
        {FILTROS.map((f) => {
          const n = filas.filter((x) => cumple(x, f.id)).length
          return (
            <button key={f.id} role="tab" aria-selected={filtro === f.id} onClick={() => setFiltro(f.id)} className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold transition ${filtro === f.id ? 'bg-tinta text-white' : 'bg-superficie text-tinta-2 ring-1 ring-linea hover:text-tinta'}`}>
              {f.texto} <span className={`rounded-full px-2 text-xs ${filtro === f.id ? 'bg-white/20' : 'bg-hundido'}`}>{n}</span>
            </button>
          )
        })}
      </div>

      <dl className="grid gap-4 rounded-xl border border-linea bg-superficie p-4 sm:grid-cols-2" aria-label="Significado de las etiquetas">
        <div className="space-y-2">
          <dt><Etiqueta tono="acento" tamano="md">Por revisar</Etiqueta></dt>
          <dd className="text-sm text-tinta-2">La inteligencia artificial (IA) ya preparó la propuesta. Falta que el Departamento de Consejería Estudiantil (DECE) la apruebe.</dd>
        </div>
        <div className="space-y-2">
          <dt><Etiqueta tono="alerta" tamano="md">Conversar pronto</Etiqueta></dt>
          <dd className="text-sm text-tinta-2">La propuesta encontró señales, como asistencia baja junto con desmotivación. Conviene priorizar la sesión.</dd>
        </div>
      </dl>

      <Tarjeta className="p-0">
        {visibles.length === 0 ? (
          <p className="p-8 text-center text-tinta-2">No hay casos con este filtro.</p>
        ) : (
          <ul className="divide-y divide-linea">
            {visibles.map((f) => (
              <li key={f.id}>
                <Link to={`/dece/${f.estudiante_codigo}`} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-1 px-5 py-4 transition hover:bg-hundido/60 sm:grid-cols-[auto_minmax(0,1fr)_minmax(0,12rem)_auto] lg:px-7">
                  <span className={`grid size-11 place-items-center rounded-full font-bold ${f.tiene_senales && f.estado !== 'aprobado' ? 'bg-alerta-suave text-alerta' : 'bg-marca-suave text-marca-oscuro'}`} aria-hidden>
                    {(f.estudiantes?.nombre_ficticio ?? '?').slice(0, 1)}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{f.estudiantes?.nombre_ficticio ?? '—'}</span>
                    <span className="block text-sm text-tinta-3">{f.estudiante_codigo} · {f.estudiantes?.curso} {f.estudiantes?.paralelo}</span>
                  </span>
                  <span className="hidden sm:block">
                    {f.estudiantes && f.estudiantes.necesidad_educativa !== 'ninguna' && <Etiqueta tono="aviso">Necesidades educativas especiales</Etiqueta>}
                  </span>
                  <span className="col-start-2 mt-1 flex flex-wrap gap-2 sm:col-start-auto sm:mt-0 sm:justify-end">
                    {f.tiene_senales && f.estado !== 'aprobado' && <Etiqueta tono="alerta" tamano="md">Conversar pronto</Etiqueta>}
                    <Etiqueta tono={ESTADO_UI[f.estado].tono} tamano="md">{ESTADO_UI[f.estado].texto}</Etiqueta>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Tarjeta>
    </div>
  )
}
