// Prueba de humo del flujo completo contra Supabase y n8n reales:
// estudiante guarda evaluación → la base recalcula el puntaje → trigger → n8n → informe.
// También comprueba que la base rechaza puntajes falsificados y duplicados.
// Deja al estudiante de prueba limpio al terminar, para no afectar la demo.
// Uso: bun --env-file=.env.local scripts/prueba-flujo.ts
import { createClient } from '@supabase/supabase-js'
import { ITEMS } from '../src/features/cuestionario/items'
import { calcularPuntaje } from '../src/features/cuestionario/puntaje'

const CODIGO = 'EST-014'
const url = process.env.VITE_SUPABASE_URL!
const anon = process.env.VITE_SUPABASE_ANON_KEY!
const admin = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } })

async function limpiar() {
  const { error } = await admin.from('evaluaciones').delete().eq('estudiante_codigo', CODIGO).eq('sintetica', false)
  if (error) throw new Error(`limpieza: ${error.message}`)
}

function comprobar(condicion: boolean, mensaje: string) {
  if (!condicion) throw new Error(`FALLA: ${mensaje}`)
  console.log(`ok  ${mensaje}`)
}

await limpiar()
try {
  const est = createClient(url, anon)
  const { error: e1 } = await est.auth.signInWithPassword({ email: 'est014@demo.ovp', password: 'demo-est-2026' })
  if (e1) throw e1

  const respuestas = Object.fromEntries(ITEMS.map((i) => [i.id, i.dimension === 'I' || i.dimension === 'R' ? 4 : 2]))
  const esperado = calcularPuntaje(respuestas)
  // Se envían puntaje, año y curso falsos: la base debe ignorarlos.
  const { data: ev, error: e2 } = await est.from('evaluaciones')
    .insert({ estudiante_codigo: CODIGO, anio_lectivo: '1999-2000', curso: 'falso', respuestas, puntajes: { R: 0 }, codigo_riasec: 'CCC' })
    .select('id, anio_lectivo, curso, puntajes, codigo_riasec').single()
  if (e2) throw e2
  comprobar(ev.codigo_riasec === esperado.codigo, `la base recalcula el código (${ev.codigo_riasec})`)
  comprobar(JSON.stringify(ev.puntajes) === JSON.stringify(esperado.dimensiones) || Object.entries(esperado.dimensiones).every(([d, v]) => ev.puntajes[d] === v), 'la base recalcula los puntajes igual que puntaje.ts')
  comprobar(ev.anio_lectivo === '2025-2026' && ev.curso === '8vo EGB', 'la base fija año y curso')

  const dup = await est.from('evaluaciones').insert({ estudiante_codigo: CODIGO, anio_lectivo: 'x', curso: 'x', respuestas, puntajes: {}, codigo_riasec: 'RIA' })
  comprobar(dup.error?.code === '23505', 'la base rechaza una segunda evaluación del mismo año')

  const incompleta = await admin.from('evaluaciones').insert({ estudiante_codigo: 'EST-015', anio_lectivo: 'x', curso: 'x', respuestas: { R1: 4 }, puntajes: {}, codigo_riasec: 'RIA' })
  comprobar(incompleta.error?.code === '22023', 'la base rechaza un cuestionario incompleto')

  const dece = createClient(url, anon)
  const { error: e3 } = await dece.auth.signInWithPassword({ email: 'dece@demo.ovp', password: 'demo-dece-2026' })
  if (e3) throw e3
  let estado = 'pendiente'
  for (let i = 0; i < 30 && estado === 'pendiente'; i++) {
    await Bun.sleep(3000)
    const { data } = await dece.from('informes').select('estado, tiene_senales, error').eq('evaluacion_id', ev.id).single()
    estado = data?.estado ?? 'pendiente'
    if (estado !== 'pendiente') console.log('informe:', JSON.stringify(data))
  }
  comprobar(estado === 'borrador', 'n8n guardó el borrador de IA')
} finally {
  await limpiar()
}
