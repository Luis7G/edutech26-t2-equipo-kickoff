// Prueba de humo del flujo completo: estudiante guarda evaluación → trigger → n8n → informe.
// Uso: bun --env-file=.env.local scripts/prueba-flujo.ts
import { createClient } from '@supabase/supabase-js'
import { ITEMS } from '../src/features/cuestionario/items'
import { calcularPuntaje } from '../src/features/cuestionario/puntaje'

const url = process.env.VITE_SUPABASE_URL!
const est = createClient(url, process.env.VITE_SUPABASE_ANON_KEY!)
const { error: e1 } = await est.auth.signInWithPassword({ email: 'est082@demo.ovp', password: 'demo-est-2026' })
if (e1) throw e1

const respuestas = Object.fromEntries(ITEMS.map((i) => [i.id, i.dimension === 'I' || i.dimension === 'R' ? 4 : 2]))
const p = calcularPuntaje(respuestas)
const { data: ev, error: e2 } = await est.from('evaluaciones')
  .insert({ estudiante_codigo: 'EST-082', anio_lectivo: '2025-2026', curso: '10mo EGB', respuestas, puntajes: p.dimensiones, codigo_riasec: p.codigo })
  .select('id').single()
if (e2) throw e2
console.log('evaluación', ev.id, p.codigo)

const dece = createClient(url, process.env.VITE_SUPABASE_ANON_KEY!)
await dece.auth.signInWithPassword({ email: 'dece@demo.ovp', password: 'demo-dece-2026' })
for (let i = 0; i < 30; i++) {
  await Bun.sleep(3000)
  const { data } = await dece.from('informes').select('estado, tiene_senales, error, contenido').eq('evaluacion_id', ev.id).single()
  if (data && data.estado !== 'pendiente') { console.log(JSON.stringify(data, null, 2)); process.exit(0) }
}
console.log('sigue pendiente tras 90 s')
