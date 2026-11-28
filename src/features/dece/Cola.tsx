import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Cargando, Etiqueta, Tarjeta, Titulo } from '../../components/ui'
import { supabase } from '../../lib/supabase'
import { ESTADO_UI } from './estados'
import { ordenarCola, type ItemCola } from './ordenCola'

const ANIO_ACTUAL = '2025-2026'

type Fila = ItemCola & { id: string; estudiantes: { nombre_ficticio: string; curso: string; paralelo: string } | null }


export function Cola() {
  const [filas, setFilas] = useState<Fila[] | null>(null)

  useEffect(() => {
    let vigente = true
    async function cargar() {
      const { data } = await supabase.from('informes')
        .select('id, estudiante_codigo, estado, tiene_senales, actualizado_en, estudiantes(nombre_ficticio, curso, paralelo), evaluaciones!inner(anio_lectivo)')
        .eq('evaluaciones.anio_lectivo', ANIO_ACTUAL)
      if (vigente && data) setFilas(ordenarCola(data as unknown as Fila[]))
    }
    cargar()
    const t = setInterval(cargar, 5000)
    return () => { vigente = false; clearInterval(t) }
  }, [])

  if (!filas) return <Cargando />

  const conSenales = filas.filter((f) => f.tiene_senales && f.estado !== 'aprobado').length
  const porRevisar = filas.filter((f) => f.estado !== 'aprobado').length
  const aprobados = filas.length - porRevisar

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <p className="text-sm text-tinta-2">Año lectivo {ANIO_ACTUAL}</p>
        <Titulo nivel={1}>Casos para acompañar</Titulo>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Indicador valor={conSenales} texto="con señales para conversar" destacado />
        <Indicador valor={porRevisar} texto="informes por revisar" />
        <Indicador valor={aprobados} texto="informes aprobados" />
      </div>
      <Tarjeta className="p-0">
        {filas.length === 0 ? (
          <p className="p-6 text-sm text-tinta-2">Todavía ningún estudiante completó su actividad OVP este año.</p>
        ) : (
          <ul className="divide-y divide-linea">
            {filas.map((f) => (
              <li key={f.id}>
                <Link to={`/dece/${f.estudiante_codigo}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-4 hover:bg-fondo focus-visible:bg-fondo focus-visible:outline-none">
                  <span className="w-20 shrink-0 font-mono text-sm text-tinta-2">{f.estudiante_codigo}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{f.estudiantes?.nombre_ficticio ?? '—'}</span>
                    <span className="block text-xs text-tinta-3">{f.estudiantes?.curso} {f.estudiantes?.paralelo}</span>
                  </span>
                  {f.tiene_senales && f.estado !== 'aprobado' && <Etiqueta tono="alerta">Señales</Etiqueta>}
                  <Etiqueta tono={ESTADO_UI[f.estado].tono}>{ESTADO_UI[f.estado].texto}</Etiqueta>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Tarjeta>
    </div>
  )
}

function Indicador({ valor, texto, destacado = false }: { valor: number; texto: string; destacado?: boolean }) {
  return (
    <div className={`rounded-2xl p-5 ring-1 ${destacado && valor > 0 ? 'bg-alerta-suave ring-alerta/20' : 'bg-superficie ring-linea'}`}>
      <p className={`text-3xl font-semibold tabular-nums ${destacado && valor > 0 ? 'text-alerta' : ''}`}>{valor}</p>
      <p className="text-sm text-tinta-2">{texto}</p>
    </div>
  )
}
