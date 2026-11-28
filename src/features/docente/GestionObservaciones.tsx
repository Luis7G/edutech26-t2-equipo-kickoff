import { useRef, useState, type ChangeEvent } from 'react'
import { Boton, Tarjeta, Titulo } from '../../components/ui'
import { supabase } from '../../lib/supabase'
import { descargarObservacionesCsv, fechaEscolar, type RevisionObservaciones } from './observacionesCsv'

import { leerObservaciones } from './leerObservaciones'

export function GestionObservaciones({ docenteCodigo, nombrePor }: {
  docenteCodigo: string
  nombrePor: ReadonlyMap<string, string>
}) {
  const archivoEntrada = useRef<HTMLInputElement>(null)
  const [revision, setRevision] = useState<RevisionObservaciones | null>(null)
  const [nombreArchivo, setNombreArchivo] = useState('')
  const [mostrarDrive, setMostrarDrive] = useState(false)
  const [accion, setAccion] = useState<'leer' | 'guardar' | null>(null)
  const [aviso, setAviso] = useState<{ error: boolean; texto: string } | null>(null)

  async function revisar(evento: ChangeEvent<HTMLInputElement>) {
    const archivo = evento.target.files?.[0]
    setRevision(null)
    setAviso(null)
    if (!archivo) return
    setNombreArchivo(archivo.name)
    setAccion('leer')
    try {
      setRevision(await leerObservaciones(archivo, new Set(nombrePor.keys()), fechaEscolar()))
    } catch {
      setAviso({ error: true, texto: 'No se pudo leer el archivo. Selecciona un CSV o un Excel (.xlsx) válido.' })
    } finally {
      evento.target.value = ''
      setAccion(null)
    }
  }

  async function importar() {
    if (!revision?.filas.length || revision.errores.length || accion) return
    setAccion('guardar')
    setAviso(null)
    const filas = revision.filas.map((fila) => ({ ...fila, docente_codigo: docenteCodigo }))
    try {
      const { error } = await supabase.from('observaciones').insert(filas)
      if (error) {
        setAviso({ error: true, texto: 'No se pudieron guardar las observaciones. Revisa tu conexión e intenta de nuevo.' })
        return
      }
      setRevision(null)
      setNombreArchivo('')
      setAviso({ error: false, texto: filas.length === 1 ? 'Se guardó 1 observación.' : `Se guardaron ${filas.length} observaciones.` })
    } finally {
      setAccion(null)
    }
  }

  return (
    <div className="space-y-5">
      <section aria-labelledby="formato-observaciones" className="space-y-2">
        <h2 id="formato-observaciones" className="text-lg font-bold">Formato requerido</h2>
        <p className="max-w-5xl text-tinta-2">El archivo debe tener exactamente estas tres columnas, en este orden: <code>codigo_estudiante</code>, <code>fecha</code> (AAAA-MM-DD) y <code>observacion</code>. Los archivos con otras columnas se rechazan.</p>
        <Boton type="button" variante="secundario"
          onClick={() => descargarObservacionesCsv('plantilla-observaciones.csv', [])}>
          Descargar plantilla CSV
        </Boton>
      </section>
      <Tarjeta className="min-w-0 space-y-4">
        <Titulo>Importar</Titulo>
        <p className="text-tinta-2">Puedes subir un archivo CSV o Excel (.xlsx).</p>
        <input ref={archivoEntrada} hidden type="file" aria-label="Archivo de observaciones"
          accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          disabled={accion !== null} onChange={revisar} />
        <div className="grid grid-cols-2 gap-3 sm:w-fit">
          <Boton type="button" variante="secundario" className="min-h-12 rounded-xl! px-3!" disabled={accion !== null}
            onClick={() => archivoEntrada.current?.click()}>
            Seleccionar archivo
          </Boton>
          <Boton type="button" variante="secundario" className="min-h-12 rounded-xl! px-3!"
            aria-expanded={mostrarDrive} aria-controls="estado-google" onClick={() => setMostrarDrive(!mostrarDrive)}>
            <svg aria-hidden width="22" height="22" className="shrink-0" viewBox="0 0 24 24">
              <path fill="#0F9D58" d="M8.4 2.5h7.2L7.2 17.1H0z" />
              <path fill="#F4B400" d="M15.6 2.5 24 17.1h-7.2L8.4 2.5z" />
              <path fill="#4285F4" d="M7.2 17.1H24l-3.6 6.2H3.6z" />
            </svg>
            Sincronizar con Google Drive
          </Boton>
        </div>
        <div id="estado-google" role="status">
          {mostrarDrive && <p className="rounded-xl bg-marca-suave p-3 text-marca-oscuro">Disponible cuando tu institución conecte Google Workspace</p>}
        </div>
        {nombreArchivo && <p className="text-sm break-words text-tinta-2">{nombreArchivo}</p>}
        {aviso && <p className={aviso.error ? 'text-alerta' : 'text-exito'} role={aviso.error ? 'alert' : 'status'}>{aviso.texto}</p>}
        {accion === 'leer' && <p role="status">Revisando el archivo…</p>}
        {revision && (revision.errores.length ? (
          <div className="space-y-2 rounded-xl border border-alerta/25 bg-alerta-suave p-4" role="alert">
            <p className="font-semibold text-alerta">Corrige estas filas y vuelve a subir el archivo.</p>
            <ul className="list-disc space-y-2 pl-5 text-sm">
              {revision.errores.map(({ fila, mensaje }) => <li key={fila}><strong>Fila {fila}.</strong> {mensaje}</li>)}
            </ul>
          </div>
        ) : (
          <div className="space-y-3">
            <p role="status" className="font-semibold">{revision.filas.length} {revision.filas.length === 1 ? 'observación válida' : 'observaciones válidas'}</p>
            <ul className="max-h-64 space-y-2 overflow-y-auto" aria-label="Vista previa de observaciones">
              {revision.filas.map((fila, i) => (
                <li key={i} className="rounded-lg bg-hundido p-3">
                  <p className="text-sm font-semibold">{nombrePor.get(fila.estudiante_codigo)} · {fila.estudiante_codigo} · {fila.fecha}</p>
                  <p className="mt-1 break-words">{fila.texto}</p>
                </li>
              ))}
            </ul>
            <Boton type="button" disabled={accion !== null} onClick={importar}>
              {accion === 'guardar' ? 'Guardando…' : 'Guardar observaciones'}
            </Boton>
          </div>
        ))}
      </Tarjeta>
    </div>
  )
}
