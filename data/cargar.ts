// Carga el dataset ficticio y el historial OVP sintético en Supabase y crea los usuarios de prueba.
// Uso: bun run data:cargar   (requiere VITE_SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY en .env.local)
// La clave de servicio solo se usa en este script local; nunca va al frontend ni a Git.
import { createClient } from '@supabase/supabase-js'
import { porcentajeAsistencia } from '../src/features/perfil/metricas'
import { generarEvaluaciones, generarObservaciones } from './historial'

const url = process.env.VITE_SUPABASE_URL
const claveServicio = process.env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !claveServicio) throw new Error('Faltan VITE_SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY en .env.local')

const db = createClient(url, claveServicio, { auth: { persistSession: false } })
const DIR = new URL('./dataset-ficticio/', import.meta.url)

export const USUARIOS_DEMO = [
  { email: 'dece@demo.ovp', clave: 'demo-dece-2026', rol: 'dece', estudiante_codigo: null, docente_codigo: null },
  { email: 'est082@demo.ovp', clave: 'demo-est-2026', rol: 'estudiante', estudiante_codigo: 'EST-082', docente_codigo: null },
  { email: 'est014@demo.ovp', clave: 'demo-est-2026', rol: 'estudiante', estudiante_codigo: 'EST-014', docente_codigo: null },
  { email: 'est234@demo.ovp', clave: 'demo-est-2026', rol: 'estudiante', estudiante_codigo: 'EST-234', docente_codigo: null },
  { email: 'docente@demo.ovp', clave: 'demo-doc-2026', rol: 'docente', estudiante_codigo: null, docente_codigo: 'DOC-02' },
] as const

type Fila = Record<string, string> & { estado: string }
async function leerCsv(nombre: string): Promise<Fila[]> {
  const [cabecera, ...filas] = (await Bun.file(new URL(nombre, DIR)).text()).trim().split('\n')
  const campos = cabecera.split(',')
  return filas.map((f) => Object.fromEntries(f.split(',').map((v, i) => [campos[i], v])) as Fila)
}

async function insertar(tabla: string, filas: object[], lote = 1000) {
  for (let i = 0; i < filas.length; i += lote) {
    const { error } = await db.from(tabla).insert(filas.slice(i, i + lote))
    if (error) throw new Error(`${tabla}: ${error.message}`)
  }
  console.log(`${tabla}: ${filas.length}`)
}

async function vaciar() {
  for (const tabla of ['informes', 'evaluaciones', 'observaciones', 'asistencia', 'notas', 'perfiles', 'docentes', 'estudiantes']) {
    const columna = ['perfiles'].includes(tabla) ? 'user_id' : ['estudiantes', 'docentes'].includes(tabla) ? 'codigo' : 'id'
    const { error } = await db.from(tabla).delete().not(columna, 'is', null)
    if (error) throw new Error(`vaciar ${tabla}: ${error.message}`)
  }
}

async function main() {
  await vaciar()

  const estudiantes = await leerCsv('estudiantes.csv')
  await insertar('estudiantes', estudiantes.map((e) => ({
    codigo: e.codigo, nombre_ficticio: e.nombre_ficticio, curso: e.curso, paralelo: e.paralelo,
    anio_nacimiento: Number(e.anio_nacimiento), genero: e.genero, necesidad_educativa: e.necesidad_educativa,
    fecha_ingreso: e.fecha_ingreso,
  })))
  await insertar('docentes', await leerCsv('docentes.csv'))

  const notas = await leerCsv('notas.csv')
  await insertar('notas', notas.map((n) => ({
    estudiante_codigo: n.codigo_estudiante, anio_lectivo: n.anio_lectivo, quimestre: Number(n.quimestre),
    parcial: Number(n.parcial), materia: n.materia, nota: Number(n.nota),
  })))

  const asistencia = await leerCsv('asistencia.csv')
  await insertar('asistencia', asistencia.map((a) => ({ estudiante_codigo: a.codigo_estudiante, fecha: a.fecha, estado: a.estado })))

  const porEstudiante = new Map<string, Fila[]>()
  for (const a of asistencia) porEstudiante.set(a.codigo_estudiante, [...(porEstudiante.get(a.codigo_estudiante) ?? []), a])
  const base = estudiantes.map((e) => ({
    codigo: e.codigo, curso: e.curso, asistencia_pct: porcentajeAsistencia(porEstudiante.get(e.codigo) ?? []) ?? 100,
  }))
  await insertar('observaciones', generarObservaciones(base))
  await insertar('evaluaciones', generarEvaluaciones(base))

  // Las evaluaciones históricas no necesitan informe: se borran los "pendiente" creados por el trigger.
  const { error } = await db.from('informes').delete().eq('estado', 'pendiente')
  if (error) throw new Error(`informes: ${error.message}`)

  for (const u of USUARIOS_DEMO) {
    const { data: lista } = await db.auth.admin.listUsers()
    const existente = lista?.users.find((x) => x.email === u.email)
    const id = existente?.id ?? (await db.auth.admin.createUser({ email: u.email, password: u.clave, email_confirm: true })).data.user?.id
    if (!id) throw new Error(`No se pudo crear ${u.email}`)
    const { error: e } = await db.from('perfiles').upsert({ user_id: id, rol: u.rol, estudiante_codigo: u.estudiante_codigo, docente_codigo: u.docente_codigo })
    if (e) throw new Error(`perfiles: ${e.message}`)
    console.log(`usuario: ${u.email} (${u.rol})`)
  }
}

await main()
