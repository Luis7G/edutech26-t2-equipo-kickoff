// Precarga evaluaciones del año actual para algunos estudiantes, para que la cola del DECE tenga casos en la demo.
// Cada inserción dispara el workflow real de n8n (no se simula el borrador).
// Uso: bun run data:precargar   (requiere SUPABASE_SERVICE_ROLE_KEY en .env.local)
import { createClient } from '@supabase/supabase-js'
import { ITEMS } from '../src/features/cuestionario/items'
import { calcularPuntaje } from '../src/features/cuestionario/puntaje'
import { ANIO_ACTUAL, prng, SEMILLA } from './historial'

const db = createClient(process.env.VITE_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } })
const CASOS = ['EST-088', 'EST-180', 'EST-089', 'EST-041', 'EST-150', 'EST-003', 'EST-021', 'EST-035', 'EST-060', 'EST-064', 'EST-110', 'EST-125', 'EST-140', 'EST-170', 'EST-190', 'EST-205', 'EST-220', 'EST-234', 'EST-216', 'EST-200']
const azar = prng(SEMILLA + 7)

for (const codigo of CASOS) {
  const { data: est } = await db.from('estudiantes').select('curso').eq('codigo', codigo).single()
  if (!est) continue
  const { count } = await db.from('evaluaciones').select('id', { count: 'exact', head: true }).eq('estudiante_codigo', codigo).eq('anio_lectivo', ANIO_ACTUAL)
  if (count) { console.log(`${codigo}: ya tiene evaluación ${ANIO_ACTUAL}`); continue }
  const favoritas = new Set([ITEMS[Math.floor(azar() * 36)].dimension, ITEMS[Math.floor(azar() * 36)].dimension])
  const respuestas = Object.fromEntries(ITEMS.map((i) => [i.id, favoritas.has(i.dimension) ? 3 + Math.round(azar()) : 1 + Math.round(azar() * 2)]))
  const p = calcularPuntaje(respuestas)
  const { error } = await db.from('evaluaciones').insert({ estudiante_codigo: codigo, anio_lectivo: ANIO_ACTUAL, curso: est.curso, respuestas, puntajes: p.dimensiones, codigo_riasec: p.codigo })
  console.log(error ? `${codigo}: ${error.message}` : `${codigo}: ${p.codigo}`)
  await Bun.sleep(1500)
}
