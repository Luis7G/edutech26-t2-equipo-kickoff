import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { EnlaceVolver } from '../../components/EnlaceVolver'
import { Boton, Cargando, Tarjeta, Titulo } from '../../components/ui'
import { leerTodas } from '../../lib/leerTodas'
import { supabase } from '../../lib/supabase'
import type { EstudianteDocente } from './filtrosDocente'
import { GestionObservacionesCsv } from './GestionObservacionesCsv'
import { RegistrarObservacion } from './RegistrarObservacion'
import { VerObservaciones } from './VerObservaciones'

const OPCIONES = {
  ver: { titulo: 'Ver observaciones', descripcion: 'Consulta, filtra y exporta las observaciones que has registrado.' },
  registrar: { titulo: 'Registrar una observación', descripcion: 'Elige a un estudiante y describe algo que observaste en clase.' },
  importar: { titulo: 'Importar observaciones', descripcion: 'Carga varias observaciones desde un archivo de valores separados por comas (CSV).' },
} as const

type Vista = keyof typeof OPCIONES
type Datos = { docente: { nombre_ficticio: string; materia_principal: string }; estudiantes: EstudianteDocente[] }

function ConexionDrive() {
  const [mostrar, setMostrar] = useState(false)
  return (
    <Tarjeta className="space-y-4">
      <Titulo>Google Drive y Sheets</Titulo>
      <Boton type="button" variante="secundario" aria-expanded={mostrar} aria-controls="estado-google"
        onClick={() => setMostrar(true)}>
        <svg aria-hidden width="22" height="22" viewBox="0 0 24 24">
          <path fill="#0F9D58" d="M8.4 2.5h7.2L7.2 17.1H0z" />
          <path fill="#F4B400" d="M15.6 2.5 24 17.1h-7.2L8.4 2.5z" />
          <path fill="#4285F4" d="M7.2 17.1H24l-3.6 6.2H3.6z" />
        </svg>
        Sincronizar con Google Drive / Sheets
      </Boton>
      <div id="estado-google" role="status" className={mostrar ? 'rounded-xl bg-marca-suave p-3 text-marca-oscuro' : ''}>
        {mostrar && 'Disponible cuando tu institución conecte Google Workspace'}
      </div>
    </Tarjeta>
  )
}

export function PanelDocente({ docenteCodigo, vista }: { docenteCodigo: string; vista?: Vista }) {
  const [datos, setDatos] = useState<Datos | null>(null)
  const [error, setError] = useState(false)
  const encabezado = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const control = new AbortController()
    Promise.all([
      supabase.from('docentes').select('nombre_ficticio, materia_principal').eq('codigo', docenteCodigo).abortSignal(control.signal).single(),
      leerTodas((inicio, fin) => supabase.from('estudiantes').select('codigo, nombre_ficticio, curso, paralelo')
        .order('nombre_ficticio').order('codigo').range(inicio, fin).abortSignal(control.signal)),
    ]).then(([docente, estudiantes]) => {
      if (control.signal.aborted) return
      if (docente.error || estudiantes.error || !docente.data || !estudiantes.data) setError(true)
      else setDatos({ docente: docente.data, estudiantes: estudiantes.data })
    })
    return () => control.abort()
  }, [docenteCodigo])

  useEffect(() => {
    window.scrollTo(0, 0)
    if (vista) encabezado.current?.focus({ preventScroll: true })
  }, [datos, vista])

  if (error) return <p role="alert" className="text-alerta">No se pudo cargar el portal docente. Recarga la página para volver a intentarlo.</p>
  if (!datos) return <Cargando texto="Cargando el portal docente…" />
  const { docente, estudiantes } = datos

  return (
    <div className="space-y-7">
      {vista && <EnlaceVolver a="/docente" texto="Volver" />}
      <div ref={encabezado} tabIndex={-1} className="space-y-2 outline-none!">
        <p className="text-base font-semibold text-marca lg:text-lg">{docente.materia_principal} · {docenteCodigo}</p>
        <h1 className="text-4xl font-extrabold tracking-tight lg:text-5xl">{vista ? OPCIONES[vista].titulo : `Hola, ${docente.nombre_ficticio.split(' ')[0]}`}</h1>
        {!vista && <p className="max-w-6xl text-tinta-2">Comparte lo que observas en el aula con el Departamento de Consejería Estudiantil (DECE).</p>}
      </div>

      {!vista && (
        <nav aria-label="Tareas del portal docente" className="grid gap-4 lg:grid-cols-3">
          {Object.entries(OPCIONES).map(([ruta, { titulo, descripcion }]) => (
            <Link to={`/docente/${ruta}`} key={ruta}
              className="group flex min-h-36 items-start justify-between gap-3 rounded-2xl border border-linea bg-superficie p-5 transition-colors hover:border-marca hover:bg-marca-suave sm:p-6">
              <div className="space-y-2">
                <h2 className="text-xl font-extrabold">{titulo}</h2>
                <p className="text-tinta-2">{descripcion}</p>
              </div>
              <svg aria-hidden width="22" height="22" className="shrink-0 text-marca-oscuro" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7">
                <path d="M4 10h11m-5-5 5 5-5 5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
          ))}
        </nav>
      )}
      {vista === 'ver' && <VerObservaciones docenteCodigo={docenteCodigo} estudiantes={estudiantes} />}
      {vista === 'registrar' && <RegistrarObservacion docenteCodigo={docenteCodigo} estudiantes={estudiantes} />}
      {vista === 'importar' && (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <GestionObservacionesCsv docenteCodigo={docenteCodigo} nombrePor={new Map(estudiantes.map((e) => [e.codigo, e.nombre_ficticio]))} />
          <ConexionDrive />
        </div>
      )}
    </div>
  )
}
