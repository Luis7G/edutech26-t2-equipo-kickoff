import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { AreaTexto, Boton, Campo, Cargando, Etiqueta, Tarjeta, Titulo } from '../../components/ui'
import { supabase } from '../../lib/supabase'
import { COLUMNAS_OBSERVACION, GestionObservacionesCsv, type ObservacionDocente } from './GestionObservacionesCsv'
import { fechaEscolar } from './observacionesCsv'

type Estudiante = { codigo: string; nombre_ficticio: string; curso: string; paralelo: string }

// Frases de apoyo: el docente las completa; describen conductas observables, no diagnósticos.
const SUGERENCIAS = [
  { tipo: 'Fortaleza', texto: 'Destacó en ' },
  { tipo: 'Fortaleza', texto: 'Mostró liderazgo al ' },
  { tipo: 'Interés', texto: 'Se interesa mucho por ' },
  { tipo: 'Atención', texto: 'En las últimas semanas se le nota ' },
  { tipo: 'Atención', texto: 'Le está costando ' },
]

const CURSOS = ['8vo EGB', '9no EGB', '10mo EGB', '1ro BGU', '2do BGU', '3ro BGU']

export function PanelDocente({ docenteCodigo }: { docenteCodigo: string }) {
  const [docente, setDocente] = useState<{ nombre_ficticio: string; materia_principal: string } | null>(null)
  const [estudiantes, setEstudiantes] = useState<Estudiante[] | null>(null)
  const [observaciones, setObservaciones] = useState<ObservacionDocente[]>([])
  const [curso, setCurso] = useState('10mo EGB')
  const [busqueda, setBusqueda] = useState('')
  const [seleccion, setSeleccion] = useState<Estudiante | null>(null)
  const [texto, setTexto] = useState('')
  const [estado, setEstado] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null)
  const [enviando, setEnviando] = useState(false)
  const reducir = useReducedMotion()

  useEffect(() => {
    let vigente = true
    Promise.all([
      supabase.from('docentes').select('nombre_ficticio, materia_principal').eq('codigo', docenteCodigo).single(),
      supabase.from('estudiantes').select('codigo, nombre_ficticio, curso, paralelo').order('nombre_ficticio'),
      supabase.from('observaciones').select(COLUMNAS_OBSERVACION).eq('docente_codigo', docenteCodigo).order('creada_en', { ascending: false }).limit(12),
    ]).then(([d, e, o]) => {
      if (!vigente) return
      setDocente(d.data)
      setEstudiantes(e.data ?? [])
      setObservaciones(o.data ?? [])
    })
    return () => { vigente = false }
  }, [docenteCodigo])

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase()
    return (estudiantes ?? []).filter((e) => e.curso === curso && (!q || e.nombre_ficticio.toLowerCase().includes(q) || e.codigo.toLowerCase().includes(q)))
  }, [estudiantes, curso, busqueda])

  const nombrePor = useMemo(() => new Map((estudiantes ?? []).map((e) => [e.codigo, e.nombre_ficticio])), [estudiantes])

  async function registrar(ev: FormEvent) {
    ev.preventDefault()
    if (!seleccion) return
    setEnviando(true)
    setEstado(null)
    const { data, error } = await supabase.from('observaciones')
      .insert({ estudiante_codigo: seleccion.codigo, docente_codigo: docenteCodigo, fecha: fechaEscolar(), texto: texto.trim() })
      .select(COLUMNAS_OBSERVACION).single()
    setEnviando(false)
    if (error) { setEstado({ tipo: 'error', texto: 'No se pudo registrar. La observación debe tener entre 5 y 600 caracteres.' }); return }
    setObservaciones((o) => [data, ...o].slice(0, 12))
    setEstado({ tipo: 'ok', texto: `Observación registrada para ${seleccion.nombre_ficticio}. El DECE la verá en su perfil.` })
    setTexto('')
  }

  if (!estudiantes) return <Cargando />

  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <p className="text-base font-semibold text-marca lg:text-lg">{docente?.materia_principal} · {docenteCodigo}</p>
        <h1 className="text-4xl font-extrabold tracking-tight lg:text-5xl">Hola, {docente?.nombre_ficticio.split(' ')[0] ?? 'docente'}</h1>
        <p className="max-w-6xl text-tinta-2">Comparte logros, intereses y otras conductas que observas en el aula con el Departamento de Consejería Estudiantil (DECE).</p>
      </header>

      <GestionObservacionesCsv docenteCodigo={docenteCodigo} nombrePor={nombrePor} alImportar={setObservaciones} />

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1fr)]">
        <Tarjeta className="space-y-4">
          <Titulo>1. Elige al estudiante</Titulo>
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Curso">
            {CURSOS.map((c) => (
              <button key={c} role="tab" aria-selected={curso === c} onClick={() => setCurso(c)} className={`rounded-full px-3 py-1.5 text-sm font-semibold transition ${curso === c ? 'bg-marca text-white' : 'bg-hundido text-tinta-2 hover:text-tinta'}`}>{c}</button>
            ))}
          </div>
          <Campo type="search" placeholder="Buscar por nombre o código" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} aria-label="Buscar estudiante" />
          <ul className="max-h-[28rem] space-y-1 overflow-y-auto pr-1">
            {filtrados.map((e) => {
              const activo = seleccion?.codigo === e.codigo
              return (
                <li key={e.codigo}>
                  <button type="button" onClick={() => { setSeleccion(e); setEstado(null) }} aria-pressed={activo} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${activo ? 'bg-marca-suave ring-1 ring-marca/40' : 'hover:bg-hundido'}`}>
                    <span className={`grid size-9 shrink-0 place-items-center rounded-full text-sm font-bold ${activo ? 'bg-marca text-white' : 'bg-hundido text-tinta-2'}`} aria-hidden>{e.nombre_ficticio.slice(0, 1)}</span>
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{e.nombre_ficticio}</span>
                      <span className="block text-xs text-tinta-3">{e.codigo} · Paralelo {e.paralelo}</span>
                    </span>
                  </button>
                </li>
              )
            })}
            {filtrados.length === 0 && <li className="p-3 text-sm text-tinta-2">No hay estudiantes con ese criterio.</li>}
          </ul>
        </Tarjeta>

        <Tarjeta className="space-y-5">
          <Titulo>2. Escribe tu observación</Titulo>
          <AnimatePresence mode="wait">
            {seleccion ? (
              <motion.form key={seleccion.codigo} onSubmit={registrar} className="space-y-4"
                initial={reducir ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
                <div className="flex items-center gap-3 rounded-2xl bg-marca-suave p-4">
                  <span className="grid size-12 place-items-center rounded-full bg-marca text-lg font-bold text-white" aria-hidden>{seleccion.nombre_ficticio.slice(0, 1)}</span>
                  <div>
                    <p className="text-lg font-bold">{seleccion.nombre_ficticio}</p>
                    <p className="text-sm text-tinta-2">{seleccion.codigo} · {seleccion.curso} {seleccion.paralelo}</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2" aria-label="Frases de inicio">
                  {SUGERENCIAS.map((s) => (
                    <button key={s.texto} type="button" onClick={() => setTexto(s.texto)} className="rounded-full bg-superficie px-3 py-1.5 text-sm ring-1 ring-linea hover:ring-marca/50">
                      <span className="font-semibold text-marca">{s.tipo}:</span> {s.texto.trim()}…
                    </button>
                  ))}
                </div>
                <label className="block space-y-1.5">
                  <span className="text-sm font-semibold">Lo que observaste</span>
                  <AreaTexto rows={6} maxLength={600} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Describe una conducta concreta que viste en clase." required />
                  <span className="flex justify-between text-xs text-tinta-3"><span>Describe hechos, no diagnósticos.</span><span>{texto.length}/600</span></span>
                </label>
                {estado && <p role={estado.tipo === 'error' ? 'alert' : 'status'} className={`rounded-xl px-3.5 py-2.5 text-sm ${estado.tipo === 'ok' ? 'bg-exito-suave text-exito' : 'bg-alerta-suave text-alerta'}`}>{estado.texto}</p>}
                <Boton type="submit" tamano="lg" className="w-full" disabled={enviando || texto.trim().length < 5}>{enviando ? 'Registrando…' : 'Registrar observación'}</Boton>
              </motion.form>
            ) : (
              <motion.div key="vacio" initial={reducir ? false : { opacity: 0 }} animate={{ opacity: 1 }} className="grid place-items-center rounded-2xl border-2 border-dashed border-linea p-10 text-center">
                <p className="mt-2 font-semibold">Elige un estudiante de la lista</p>
                <p className="text-sm text-tinta-2">Tu observación llegará al perfil que revisa el DECE.</p>
              </motion.div>
            )}
          </AnimatePresence>
        </Tarjeta>

        <Tarjeta className="space-y-4">
          <div className="flex items-baseline justify-between">
            <Titulo>Tus registros recientes</Titulo>
            <Etiqueta tono="acento">{observaciones.length}</Etiqueta>
          </div>
          <ul className="space-y-3">
            <AnimatePresence initial={false}>
              {observaciones.map((o) => (
                <motion.li key={o.id} layout={!reducir} initial={reducir ? false : { opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} className="rounded-xl bg-hundido/70 p-3.5">
                  <p className="text-sm font-semibold text-tinta-2">{nombrePor.get(o.estudiante_codigo) ?? o.estudiante_codigo} · {o.fecha}</p>
                  <p className="mt-1 text-sm break-words">{o.texto}</p>
                </motion.li>
              ))}
            </AnimatePresence>
            {observaciones.length === 0 && <li className="text-sm text-tinta-2">Aún no registras observaciones.</li>}
          </ul>
        </Tarjeta>
      </div>
    </div>
  )
}
