import { useState, type ChangeEvent } from 'react'
import { Boton, Tarjeta, Titulo } from '../../components/ui'
import { supabase } from '../../lib/supabase'
import { descargarObservacionesCsv, fechaEscolar, validarObservacionesCsv, type FilaObservacion, type RevisionCsv } from './observacionesCsv'

export type ObservacionDocente = FilaObservacion & { id: number; creada_en: string }
export const COLUMNAS_OBSERVACION = 'id, estudiante_codigo, fecha, texto, creada_en'

type Props = {
  docenteCodigo: string
  nombrePor: ReadonlyMap<string, string>
  alImportar: (filas: ObservacionDocente[]) => void
}

export function GestionObservacionesCsv({ docenteCodigo, nombrePor, alImportar }: Props) {
  const [abierto, setAbierto] = useState(false)
  const [revision, setRevision] = useState<RevisionCsv | null>(null)
  const [accion, setAccion] = useState<'leer' | 'guardar' | 'exportar' | null>(null)
  const [aviso, setAviso] = useState<{ error: boolean; texto: string } | null>(null)

  async function revisar(evento: ChangeEvent<HTMLInputElement>) {
    const archivo = evento.target.files?.[0]
    setRevision(null)
    setAviso(null)
    if (!archivo) return
    setAccion('leer')
    try {
      setRevision(validarObservacionesCsv(await archivo.text(), new Set(nombrePor.keys()), fechaEscolar()))
    } catch {
      setAviso({ error: true, texto: 'No se pudo leer el archivo. Vuelve a seleccionarlo.' })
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
      setAbierto(false)
      setAviso({ error: false, texto: filas.length === 1 ? 'Se guardó 1 observación.' : `Se guardaron ${filas.length} observaciones.` })
      const recientes = await supabase.from('observaciones').select(COLUMNAS_OBSERVACION)
        .eq('docente_codigo', docenteCodigo).order('creada_en', { ascending: false }).order('id', { ascending: false }).limit(12)
      if (recientes.data) alImportar(recientes.data)
    } finally {
      setAccion(null)
    }
  }

  async function exportar() {
    setAccion('exportar')
    setAviso(null)
    try {
      const filas: FilaObservacion[] = []
      const limite = 500
      let ultimo = 0
      // Paginación por ID para evitar el límite de respuestas de Supabase.
      while (true) {
        const { data, error } = await supabase.from('observaciones').select('id, estudiante_codigo, fecha, texto')
          .eq('docente_codigo', docenteCodigo).gt('id', ultimo).order('id').limit(limite)
        if (error) {
          setAviso({ error: true, texto: 'No se pudo exportar el archivo. Intenta de nuevo.' })
          return
        }
        filas.push(...data)
        if (data.length < limite) break
        ultimo = data[data.length - 1].id
      }
      descargarObservacionesCsv('mis-observaciones.csv', filas)
    } finally {
      setAccion(null)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        <Boton type="button" variante="secundario" disabled={accion !== null} aria-expanded={abierto} aria-controls="carga-observaciones"
          onClick={() => { setAbierto(!abierto); setRevision(null); setAviso(null) }}>Subir observaciones (CSV)</Boton>
        <Boton type="button" variante="secundario" disabled={accion !== null} onClick={exportar}>
          {accion === 'exportar' ? 'Exportando…' : 'Exportar mis observaciones (CSV)'}
        </Boton>
      </div>
      {aviso && <p className={aviso.error ? 'text-alerta' : 'text-exito'} role={aviso.error ? 'alert' : 'status'}>{aviso.texto}</p>}
      <div id="carga-observaciones" hidden={!abierto}>
        {abierto && (
          <Tarjeta className="space-y-4">
            <Titulo>Importar observaciones</Titulo>
            <p className="text-tinta-2">Usa la plantilla con el código del estudiante, una fecha en formato AAAA-MM-DD y una observación de 5 a 600 caracteres por fila.</p>
            <div className="flex flex-wrap items-end gap-3">
              <Boton type="button" variante="secundario"
                onClick={() => descargarObservacionesCsv('plantilla-observaciones.csv', [])}>
                Descargar plantilla CSV
              </Boton>
              <label className="block min-w-0 max-w-full space-y-1 text-sm font-semibold">
                <span>Archivo CSV</span>
                <input type="file" accept=".csv,text/csv" disabled={accion !== null} onChange={revisar}
                  className="block max-w-full rounded-lg border border-linea bg-fondo text-sm file:mr-3 file:border-0 file:bg-marca-suave file:px-3 file:py-2.5 file:font-semibold file:text-marca-oscuro" />
              </label>
            </div>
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
        )}
      </div>
    </div>
  )
}
