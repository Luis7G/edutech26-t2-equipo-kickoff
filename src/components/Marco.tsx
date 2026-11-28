import type { ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import { cerrarSesion, useSesion } from '../features/auth/sesion'
import { Logo } from './Logo'

const ROL = {
  estudiante: 'Estudiante',
  dece: 'Consejería estudiantil · DECE',
  docente: 'Docente',
} as const

const NAVEGACION = {
  dece: [
    { a: '/dece', texto: 'Panel', fin: true },
    { a: '/dece/casos', texto: 'Casos' },
  ],
  docente: [{ a: '/docente', texto: 'Observaciones', fin: true }],
  estudiante: [],
} as const

export function Marco({ children }: { children: ReactNode }) {
  const sesion = useSesion()
  if (sesion.estado !== 'activo') return <>{children}</>
  const { perfil } = sesion
  const inicial = perfil.email.slice(0, 1).toUpperCase()

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-linea/80 bg-superficie/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[120rem] items-center gap-6 px-4 sm:px-6 lg:px-10">
          <Logo />
          <nav aria-label="Principal" className="hidden items-center gap-1 md:flex">
            {NAVEGACION[perfil.rol].map((n) => (
              <NavLink
                key={n.a}
                to={n.a}
                end={'fin' in n}
                className={({ isActive }) => `rounded-full px-4 py-2 text-sm font-semibold transition-colors ${isActive ? 'bg-marca-suave text-marca-oscuro' : 'text-tinta-2 hover:bg-hundido hover:text-tinta'}`}
              >
                {n.texto}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-3">
            <div className="hidden text-right leading-tight sm:block">
              <p className="text-sm font-semibold">{ROL[perfil.rol]}</p>
              <p className="text-xs text-tinta-3">{perfil.estudiante_codigo ?? perfil.docente_codigo ?? 'Unidad Educativa'}</p>
            </div>
            <span className="grid size-9 place-items-center rounded-full bg-marca text-sm font-bold text-white" aria-hidden>{inicial}</span>
            <button type="button" onClick={() => cerrarSesion()} className="rounded-full px-3 py-2 text-sm font-semibold text-tinta-2 hover:bg-hundido hover:text-tinta">
              Salir
            </button>
          </div>
        </div>
        {NAVEGACION[perfil.rol].length > 0 && (
          <nav aria-label="Principal móvil" className="flex gap-1 overflow-x-auto px-4 pb-2 md:hidden">
            {NAVEGACION[perfil.rol].map((n) => (
              <NavLink key={n.a} to={n.a} end={'fin' in n} className={({ isActive }) => `shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold ${isActive ? 'bg-marca-suave text-marca-oscuro' : 'text-tinta-2'}`}>
                {n.texto}
              </NavLink>
            ))}
          </nav>
        )}
      </header>
      <main className="mx-auto max-w-[120rem] px-4 py-6 sm:px-6 lg:px-10 lg:py-10">{children}</main>
    </div>
  )
}
