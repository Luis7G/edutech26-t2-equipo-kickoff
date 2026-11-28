import { motion, useReducedMotion } from 'motion/react'
import { useState, type FormEvent } from 'react'
import { Logo, LogoMarca } from '../../components/Logo'
import { Boton, Campo } from '../../components/ui'
import { supabase } from '../../lib/supabase'

// Cuentas institucionales de acceso rápido para la presentación (datos sintéticos, ver README).
const ACCESOS = [
  { rol: 'Estudiante', detalle: '10.º de Educación General Básica · Paralelo A', email: 'est082@demo.ovp', clave: 'demo-est-2026', inicial: 'E' },
  { rol: 'Consejería', detalle: 'Departamento de Consejería Estudiantil (DECE)', email: 'dece@demo.ovp', clave: 'demo-dece-2026', inicial: 'C' },
  { rol: 'Docente', detalle: 'Matemática', email: 'docente@demo.ovp', clave: 'demo-doc-2026', inicial: 'D' },
]

const CIFRAS = [
  { valor: '8.º a Bachillerato', texto: 'trayectoria vocacional por año' },
  { valor: '3 fuentes', texto: 'actividades de orientación, notas y observaciones docentes' },
  { valor: 'Revisión', texto: 'la consejería aprueba los informes' },
]

function IconoGoogle() {
  return (
    <svg viewBox="0 0 24 24" className="size-5" aria-hidden="true">
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.7v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8Z" />
      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.3a12 12 0 0 0 0 10.8l4-3.1Z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.9 3.6-4.9 6.7-4.9Z" />
    </svg>
  )
}

export function Login() {
  const [email, setEmail] = useState('')
  const [clave, setClave] = useState('')
  const [mensaje, setMensaje] = useState<{ tipo: 'error' | 'info'; texto: string } | null>(null)
  const [enviando, setEnviando] = useState(false)
  const reducir = useReducedMotion()

  async function entrar(e?: FormEvent, credenciales = { email, clave }) {
    e?.preventDefault()
    setEnviando(true)
    setMensaje(null)
    const { error } = await supabase.auth.signInWithPassword({ email: credenciales.email, password: credenciales.clave })
    if (error) setMensaje({ tipo: 'error', texto: 'El correo o la contraseña no coinciden. Revisa e intenta de nuevo.' })
    setEnviando(false)
  }

  const aparecer = (retraso: number) => ({
    initial: reducir ? false : { opacity: 0, y: 14 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.6, delay: retraso, ease: [0.22, 1, 0.36, 1] as const },
  })

  return (
    <div className="grid min-h-dvh lg:grid-cols-[1.15fr_1fr]">
      {/* Panel visual */}
      <aside className="relative hidden overflow-hidden bg-noche lg:block">
        <motion.img
          src="/img/aula.jpg"
          alt=""
          className="absolute inset-0 size-full object-cover object-[center_80%]"
          initial={reducir ? false : { scale: 1.08 }}
          animate={{ scale: 1 }}
          transition={{ duration: 2.4, ease: [0.22, 1, 0.36, 1] }}
        />
        <div className="absolute inset-0 bg-[linear-gradient(170deg,rgb(11_31_46/0.6)_0%,rgb(11_31_46/0.5)_40%,rgb(7_89_85/0.94)_100%)]" />
        <div className="relative flex h-full flex-col justify-between p-10 xl:p-14">
          <Logo claro />
          <div className="max-w-5xl space-y-6">
            <motion.h2 {...aparecer(0.2)} className="max-w-3xl text-4xl font-extrabold leading-[1.08] tracking-[-0.015em] text-white text-balance xl:text-5xl">
              Un perfil vocacional que crece con cada estudiante.
            </motion.h2>
            <motion.p {...aparecer(0.3)} className="text-lg leading-relaxed text-white/90 text-pretty">
              Brújula acompaña la Orientación Vocacional y Profesional (OVP) desde 8.º <abbr title="Educación General Básica">EGB</abbr> hasta el Bachillerato. Reúne actividades de intereses, resultados por año e informes que revisa la consejería estudiantil.
            </motion.p>
            <motion.dl {...aparecer(0.5)} className="grid grid-cols-3 gap-4 border-t border-white/20 pt-6">
              {CIFRAS.map((c) => (
                <div key={c.valor}>
                  <dt className="text-xl font-extrabold text-white">{c.valor}</dt>
                  <dd className="text-sm text-white/90">{c.texto}</dd>
                </div>
              ))}
            </motion.dl>
          </div>
        </div>
      </aside>

      {/* Formulario */}
      <main className="flex items-center justify-center bg-superficie px-5 py-10 sm:px-10">
        <motion.div {...aparecer(0.1)} className="mx-auto w-full max-w-md space-y-8">
          <div className="space-y-5 text-center">
            <div className="flex justify-center lg:hidden"><Logo /></div>
            <div className="space-y-2">
              <h1 className="text-3xl font-extrabold tracking-[-0.015em] text-balance sm:text-4xl">Te damos la bienvenida</h1>
              <p className="text-tinta-2">Ingresa con la cuenta de tu institución educativa.</p>
            </div>
          </div>

          <Boton
            variante="secundario"
            tamano="lg"
            className="w-full"
            onClick={() => setMensaje({ tipo: 'info', texto: 'El acceso con Google se activa cuando tu institución vincula su dominio. Mientras tanto, usa tu correo y contraseña.' })}
          >
            <IconoGoogle /> Continuar con Google
          </Boton>

          <div className="flex items-center gap-3 text-xs font-semibold text-tinta-2">
            <span className="h-px flex-1 bg-linea" /> o con tu correo <span className="h-px flex-1 bg-linea" />
          </div>

          <form className="space-y-4" onSubmit={entrar}>
            <label className="block space-y-1.5">
              <span className="text-sm font-semibold">Correo institucional</span>
              <Campo type="email" autoComplete="username" placeholder="nombre@colegio.edu.ec" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </label>
            <label className="block space-y-1.5">
              <span className="flex justify-between text-sm font-semibold">
                Contraseña
                <button type="button" className="font-medium text-marca hover:underline" onClick={() => setMensaje({ tipo: 'info', texto: 'Para restablecer tu contraseña, comunícate con la secretaría o la consejería de tu colegio.' })}>¿La olvidaste?</button>
              </span>
              <Campo type="password" autoComplete="current-password" value={clave} onChange={(e) => setClave(e.target.value)} required />
            </label>
            {mensaje && (
              <p role={mensaje.tipo === 'error' ? 'alert' : 'status'} className={`rounded-xl px-3.5 py-2.5 text-sm ${mensaje.tipo === 'error' ? 'bg-alerta-suave text-alerta' : 'bg-marca-suave text-marca-oscuro'}`}>
                {mensaje.texto}
              </p>
            )}
            <Boton type="submit" tamano="lg" className="w-full" disabled={enviando}>{enviando ? 'Ingresando…' : 'Ingresar'}</Boton>
          </form>

          <section aria-labelledby="accesos" className="space-y-3 rounded-2xl bg-hundido/70 p-4">
            <h3 id="accesos" className="text-sm font-bold text-tinta-2">Acceso rápido por perfil</h3>
            <div className="grid gap-2">
              {ACCESOS.map((a) => (
                <button
                  key={a.email}
                  type="button"
                  disabled={enviando}
                  onClick={() => entrar(undefined, a)}
                  className="group flex items-center gap-3 rounded-xl bg-superficie px-3.5 py-2.5 text-left ring-1 ring-linea transition hover:-translate-y-0.5 hover:shadow-(--shadow-suave) hover:ring-marca/40 disabled:opacity-60"
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-marca-suave text-sm font-extrabold text-marca-oscuro" aria-hidden>{a.inicial}</span>
                  <span className="flex-1">
                    <span className="block font-semibold">{a.rol}</span>
                    <span className="block text-sm text-tinta-2">{a.detalle}</span>
                  </span>
                  <svg aria-hidden viewBox="0 0 24 24" className="size-4 shrink-0 text-marca-oscuro transition group-hover:translate-x-0.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14m-7-7 7 7-7 7" /></svg>
                </button>
              ))}
            </div>
          </section>

          <p className="flex items-center justify-center gap-2 text-xs text-tinta-2">
            <LogoMarca className="size-4 shrink-0" /> El acceso a la información depende del rol de tu cuenta.
          </p>
        </motion.div>
      </main>
    </div>
  )
}
