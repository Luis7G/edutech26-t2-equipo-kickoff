import { useEffect, useState } from 'react'
import { Boton, Campo, Cargando, Tarjeta } from '../../components/ui'
import { leerTodas } from '../../lib/leerTodas'
import { supabase } from '../../lib/supabase'
import { cursosDe, filtrarObservaciones, paralelosDe, type EstudianteDocente } from './filtrosDocente'
import { descargarObservacionesCsv, type FilaObservacion } from './observacionesCsv'
import { SelectorDocente } from './SelectorDocente'

type Observacion = FilaObservacion & { id: number }

export function VerObservaciones({ docenteCodigo, estudiantes }: { docenteCodigo: string; estudiantes: EstudianteDocente[] }) {
  const [observaciones, setObservaciones] = useState<Observacion[] | null>(null)
  const [error, setError] = useState(false)
  const [desde, setDesde] = useState('')
  const [hasta, setHasta] = useState('')
  const [curso, setCurso] = useState('')
  const [paralelo, setParalelo] = useState('')
  const [estudiante, setEstudiante] = useState('')
  const cursos = cursosDe(estudiantes)
  const paralelos = paralelosDe(estudiantes, curso)
  const candidatos = estudiantes.filter((e) => (!curso || e.curso === curso) && (!paralelo || e.paralelo === paralelo))
  const porCodigo = new Map(estudiantes.map((e) => [e.codigo, e]))

  useEffect(() => {
    const control = new AbortController()
    leerTodas((inicio, fin) => supabase.from('observaciones').select('id, estudiante_codigo, fecha, texto')
      .eq('docente_codigo', docenteCodigo).order('fecha', { ascending: false }).order('id', { ascending: false })
      .range(inicio, fin).abortSignal(control.signal)).then(({ data, error }) => {
      if (control.signal.aborted) return
      if (error) setError(true)
      else setObservaciones(data)
    })
    return () => control.abort()
  }, [docenteCodigo])

  if (error) return <p role="alert" className="text-alerta">No se pudieron cargar tus observaciones. Recarga la página para volver a intentarlo.</p>
  if (!observaciones) return <Cargando texto="Cargando tus observaciones…" />

  const rangoInvalido = desde && hasta && desde > hasta
  const visibles = filtrarObservaciones(observaciones, porCodigo, { desde, hasta, curso, paralelo, estudiante })

  return (
    <div className="space-y-5">
      <Tarjeta className="grid grid-cols-2 gap-4 xl:grid-cols-6">
        <label className="grid min-w-0 gap-1.5 text-sm font-semibold">Desde
          <Campo type="date" className="min-w-0 px-2! text-sm!" value={desde} max={hasta || undefined} onChange={(e) => setDesde(e.target.value)} />
        </label>
        <label className="grid min-w-0 gap-1.5 text-sm font-semibold">Hasta
          <Campo type="date" className="min-w-0 px-2! text-sm!" value={hasta} min={desde || undefined} onChange={(e) => setHasta(e.target.value)} />
        </label>
        <SelectorDocente etiqueta="Curso" value={curso} cambiar={(valor) => { setCurso(valor); setParalelo(''); setEstudiante('') }}>
          <option value="">Todos</option>
          {cursos.map((valor) => <option key={valor}>{valor}</option>)}
        </SelectorDocente>
        <SelectorDocente etiqueta="Paralelo" value={paralelo} cambiar={(valor) => { setParalelo(valor); setEstudiante('') }}>
          <option value="">Todos</option>
          {paralelos.map((valor) => <option key={valor}>{valor}</option>)}
        </SelectorDocente>
        <div className="col-span-2 min-w-0">
          <SelectorDocente etiqueta="Estudiante" value={estudiante} cambiar={setEstudiante}>
            <option value="">Todos los estudiantes</option>
            {candidatos.map((e) => <option key={e.codigo} value={e.codigo}>{e.nombre_ficticio} · {e.codigo}</option>)}
          </SelectorDocente>
        </div>
        {rangoInvalido && <p className="col-span-2 text-sm text-alerta" role="alert">La fecha inicial debe ser anterior o igual a la fecha final.</p>}
      </Tarjeta>
      <Tarjeta className="min-w-0 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-semibold" role="status">{visibles.length} {visibles.length === 1 ? 'observación' : 'observaciones'}</p>
          <Boton type="button" variante="secundario" disabled={!visibles.length}
            onClick={() => descargarObservacionesCsv('mis-observaciones.csv', visibles)}>Exportar (CSV)</Boton>
        </div>
        {visibles.length > 0 && <p className="text-sm text-tinta-2 md:hidden">Desliza la tabla para leer la observación completa.</p>}
        {visibles.length ? (
          <div className="overflow-x-auto" role="region" aria-label="Tabla de observaciones" tabIndex={0}>
            <table className="w-full min-w-[37rem] text-sm">
              <thead className="border-b border-linea text-left">
                <tr>{['Fecha', 'Estudiante', 'Curso', 'Paralelo', 'Observación'].map((titulo) => (
                  <th scope="col" key={titulo} className="px-2 py-3">{titulo}</th>
                ))}</tr>
              </thead>
              <tbody className="divide-y divide-linea">
                {visibles.map((o) => {
                  const datos = porCodigo.get(o.estudiante_codigo)
                  return (
                    <tr key={o.id} className="align-top">
                      <td className="px-2 py-3 whitespace-nowrap tabular-nums"><time dateTime={o.fecha}>{o.fecha}</time></td>
                      <td className="px-2 py-3"><span className="block font-semibold">{datos?.nombre_ficticio ?? o.estudiante_codigo}</span>{datos && <span className="text-xs text-tinta-2">{o.estudiante_codigo}</span>}</td>
                      <td className="px-2 py-3 whitespace-nowrap">{datos?.curso ?? '—'}</td>
                      <td className="px-2 py-3">{datos?.paralelo ?? '—'}</td>
                      <td className="min-w-48 px-2 py-3 whitespace-pre-wrap break-words">{o.texto}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : <p className="text-tinta-2">{observaciones.length ? 'No hay observaciones con estos filtros.' : 'Aún no has registrado observaciones.'}</p>}
      </Tarjeta>
    </div>
  )
}
