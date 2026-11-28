import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { useState, type FormEvent } from 'react'
import { AreaTexto, Boton, Campo, Tarjeta, Titulo } from '../../components/ui'
import { supabase } from '../../lib/supabase'
import { cursosDe, paralelosDe, type EstudianteDocente } from './filtrosDocente'
import { fechaEscolar } from './observacionesCsv'
import { SelectorDocente } from './SelectorDocente'

// Frases de apoyo: el docente las completa; describen conductas observables, no diagnósticos.
const SUGERENCIAS = [
  { tipo: 'Fortaleza', texto: 'Destacó en ' },
  { tipo: 'Fortaleza', texto: 'Mostró liderazgo al ' },
  { tipo: 'Interés', texto: 'Se interesa mucho por ' },
  { tipo: 'Atención', texto: 'En las últimas semanas se le nota ' },
  { tipo: 'Atención', texto: 'Le está costando ' },
]

export function RegistrarObservacion({ docenteCodigo, estudiantes }: { docenteCodigo: string; estudiantes: EstudianteDocente[] }) {
  const cursos = cursosDe(estudiantes)
  const [curso, setCurso] = useState(cursos.includes('10mo EGB') ? '10mo EGB' : '')
  const [paralelo, setParalelo] = useState('')
  const [busqueda, setBusqueda] = useState('')
  const [seleccion, setSeleccion] = useState<EstudianteDocente | null>(null)
  const [texto, setTexto] = useState('')
  const [estado, setEstado] = useState<{ tipo: 'ok' | 'error'; texto: string } | null>(null)
  const [enviando, setEnviando] = useState(false)
  const reducir = useReducedMotion()
  const paralelos = paralelosDe(estudiantes, curso)
  const q = busqueda.trim().toLowerCase()
  const filtrados = estudiantes.filter((e) => (!curso || e.curso === curso) && (!paralelo || e.paralelo === paralelo)
    && (!q || e.nombre_ficticio.toLowerCase().includes(q) || e.codigo.toLowerCase().includes(q)))

  async function registrar(ev: FormEvent) {
    ev.preventDefault()
    if (!seleccion) return
    setEnviando(true)
    setEstado(null)
    const { error } = await supabase.from('observaciones')
      .insert({ estudiante_codigo: seleccion.codigo, docente_codigo: docenteCodigo, fecha: fechaEscolar(), texto: texto.trim() })
    setEnviando(false)
    if (error) { setEstado({ tipo: 'error', texto: 'No se pudo registrar. La observación debe tener entre 5 y 600 caracteres.' }); return }
    setEstado({ tipo: 'ok', texto: `Observación registrada para ${seleccion.nombre_ficticio}. El equipo de Consejería Estudiantil la verá en su perfil.` })
    setTexto('')
  }


  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
        <Tarjeta className="space-y-4">
          <Titulo>1. Elige al estudiante</Titulo>
          <div className="grid gap-3 sm:grid-cols-2">
            <SelectorDocente etiqueta="Curso" value={curso} cambiar={(valor) => { setCurso(valor); setParalelo('') }}>
              <option value="">Todos los cursos</option>
              {cursos.map((valor) => <option key={valor}>{valor}</option>)}
            </SelectorDocente>
            <SelectorDocente etiqueta="Paralelo" value={paralelo} cambiar={setParalelo}>
              <option value="">Todos los paralelos</option>
              {paralelos.map((valor) => <option key={valor}>{valor}</option>)}
            </SelectorDocente>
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
                      <span className="block text-xs text-tinta-2">{e.codigo} · {e.curso} · Paralelo {e.paralelo}</span>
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
                <p className="text-sm text-tinta-2">Tu observación aparecerá en el perfil del estudiante.</p>
              </motion.div>
            )}
          </AnimatePresence>
        </Tarjeta>

    </div>
  )
}
