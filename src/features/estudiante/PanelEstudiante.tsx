import { useCallback, useEffect, useState } from 'react'
import { Cargando, Tarjeta, Titulo } from '../../components/ui'
import { supabase } from '../../lib/supabase'
import { leerContenido, type ContenidoInforme } from '../../types/informe'
import { Cuestionario } from '../cuestionario/Cuestionario'
import { Resultado } from '../cuestionario/Resultado'
import { claveProgreso } from '../cuestionario/progreso'
import type { Respuestas } from '../cuestionario/puntaje'
import { Trayectoria, type EvaluacionResumen } from '../perfil/Trayectoria'

const ANIO_ACTUAL = '2025-2026'

type Datos = {
  curso: string
  evaluaciones: (EvaluacionResumen & { respuestas: Respuestas; sintetica: boolean })[]
  informe: ContenidoInforme | null
}

export function PanelEstudiante({ codigo }: { codigo: string }) {
  const [datos, setDatos] = useState<Datos | null>(null)
  const [error, setError] = useState<string | null>(null)

  const cargar = useCallback(async () => {
    const [est, evs, inf] = await Promise.all([
      supabase.from('estudiantes').select('curso').eq('codigo', codigo).single(),
      supabase.from('evaluaciones').select('id, anio_lectivo, curso, codigo_riasec, puntajes, respuestas, sintetica').eq('estudiante_codigo', codigo).order('anio_lectivo').order('creada_en'),
      supabase.from('informes').select('contenido').eq('estudiante_codigo', codigo).eq('estado', 'aprobado').order('aprobado_en', { ascending: false }).limit(1),
    ])
    if (est.error || evs.error) { setError('No se pudo cargar tu perfil.'); return }
    setDatos({ curso: est.data.curso, evaluaciones: evs.data as Datos['evaluaciones'], informe: inf.data?.[0] ? leerContenido(inf.data[0].contenido) : null })
  }, [codigo])

  useEffect(() => { cargar() }, [cargar])

  async function guardar(respuestas: Respuestas, p: { dimensiones: Record<string, number>; codigo: string }) {
    if (!datos) return
    const { error } = await supabase.from('evaluaciones').insert({
      // La base recalcula puntajes, código, año y curso a partir de las respuestas.
      estudiante_codigo: codigo, anio_lectivo: ANIO_ACTUAL, curso: datos.curso, respuestas, puntajes: p.dimensiones, codigo_riasec: p.codigo,
    })
    // 23505: ya existe una evaluación de este año (por ejemplo, un reintento que sí se guardó).
    if (error && error.code !== '23505') throw new Error('No se pudo guardar tu cuestionario. Revisa tu conexión e intenta de nuevo.')
    await cargar()
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (error) return <p className="text-alerta" role="alert">{error}</p>
  if (!datos) return <Cargando />

  const actual = [...datos.evaluaciones].reverse().find((e) => e.anio_lectivo === ANIO_ACTUAL)
  if (!actual) return <Cuestionario clave={claveProgreso(codigo, ANIO_ACTUAL)} onEnviar={guardar} />

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <p className="text-sm text-tinta-2">{codigo} · {datos.curso}</p>
        <Titulo nivel={1}>Tu perfil vocacional</Titulo>
      </div>
      <Resultado puntajes={actual.puntajes} codigo={actual.codigo_riasec} respuestas={actual.respuestas} />
      <Tarjeta className="space-y-4">
        <Titulo>Tu trayectoria</Titulo>
        <p className="text-sm text-tinta-2">Tus intereses cambian con el tiempo, y eso es normal. Esta es tu evolución desde 8.º.</p>
        <Trayectoria evaluaciones={datos.evaluaciones} />
      </Tarjeta>
      <Tarjeta className="space-y-3">
        <Titulo>Tu informe de orientación</Titulo>
        {datos.informe ? (
          <>
            <p className="text-pretty">{datos.informe.resumen}</p>
            <ul className="list-disc space-y-1 pl-5 text-tinta-2">
              {datos.informe.areas_para_explorar.map((a) => <li key={a.area}><span className="font-medium text-tinta">{a.area}:</span> {a.por_que}</li>)}
            </ul>
          </>
        ) : (
          <p className="text-sm text-tinta-2">Tu consejero o consejera del DECE revisará tus resultados y conversará contigo en tu sesión individual.</p>
        )}
      </Tarjeta>
    </div>
  )
}
