import { useState, type FormEvent } from 'react'
import { Boton, Tarjeta, Titulo } from '../../components/ui'
import { supabase } from '../../lib/supabase'

const DEMO = [
  { etiqueta: 'Estudiante EST-082 (10.º EGB)', email: 'est082@demo.ovp', clave: 'demo-est-2026' },
  { etiqueta: 'Estudiante EST-014 (8.º EGB)', email: 'est014@demo.ovp', clave: 'demo-est-2026' },
  { etiqueta: 'Profesional del DECE', email: 'dece@demo.ovp', clave: 'demo-dece-2026' },
]

export function Login() {
  const [email, setEmail] = useState('')
  const [clave, setClave] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)

  async function entrar(e?: FormEvent, credenciales = { email, clave }) {
    e?.preventDefault()
    setEnviando(true)
    setError(null)
    const { error } = await supabase.auth.signInWithPassword({ email: credenciales.email, password: credenciales.clave })
    if (error) setError('Correo o clave incorrectos.')
    setEnviando(false)
  }

  return (
    <div className="mx-auto grid max-w-4xl gap-10 py-6 md:grid-cols-[1.1fr_1fr] md:items-center">
      <div className="space-y-4">
        <p className="text-sm font-medium text-acento">Orientación Vocacional y Profesional</p>
        <Titulo nivel={1}>La trayectoria vocacional de cada estudiante, de 8.º a Bachillerato.</Titulo>
        <p className="text-tinta-2 text-pretty">
          El estudiante responde sus actividades OVP. El sistema integra notas, asistencia y observaciones docentes, y prepara
          un borrador de informe con evidencia para que el DECE lo revise y apruebe.
        </p>
      </div>
      <Tarjeta>
        <form className="space-y-4" onSubmit={entrar}>
          <Titulo>Iniciar sesión</Titulo>
          <label className="block space-y-1 text-sm">
            <span className="text-tinta-2">Correo</span>
            <input className="w-full rounded-xl bg-fondo px-3 py-2.5 text-base ring-1 ring-linea outline-none focus:ring-2 focus:ring-acento" type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </label>
          <label className="block space-y-1 text-sm">
            <span className="text-tinta-2">Clave</span>
            <input className="w-full rounded-xl bg-fondo px-3 py-2.5 text-base ring-1 ring-linea outline-none focus:ring-2 focus:ring-acento" type="password" autoComplete="current-password" value={clave} onChange={(e) => setClave(e.target.value)} required />
          </label>
          {error && <p className="text-sm text-alerta" role="alert">{error}</p>}
          <Boton type="submit" className="w-full" disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</Boton>
        </form>
        <div className="mt-6 border-t border-linea pt-4">
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-tinta-3">Usuarios de prueba</p>
          <div className="grid gap-2">
            {DEMO.map((u) => (
              <Boton key={u.email} variante="secundario" className="justify-start" disabled={enviando} onClick={() => entrar(undefined, u)}>
                {u.etiqueta}
              </Boton>
            ))}
          </div>
        </div>
      </Tarjeta>
    </div>
  )
}
