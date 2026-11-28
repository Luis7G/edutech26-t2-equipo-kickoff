import type { ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { cerrarSesion, useSesion } from '../features/auth/sesion'
import { Logo } from './Logo'

const ROL = {
  estudiante: 'Estudiante',
  dece: 'Departamento de Consejería Estudiantil',
  docente: 'Docente',
} as const

const NAVEGACION_DECE = [
  { ruta: '/dece', texto: 'Panel' },
  { ruta: '/dece/casos', texto: 'Casos' },
] as const

export function Marco({ children }: { children: ReactNode }) {
  const sesion = useSesion()
  const { pathname } = useLocation()
  if (sesion.estado !== 'activo') return <>{children}</>
  const { perfil } = sesion
  const esDece = perfil.rol === 'dece'
  const rutaActiva = pathname.replace(/\/$/, '') === '/dece' ? '/dece' : '/dece/casos'
  const inicial = perfil.email.slice(0, 1).toUpperCase()

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-linea/80 bg-superficie/85 backdrop-blur-md">
        <div className={`mx-auto grid max-w-[120rem] grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 px-4 sm:px-6 lg:px-10 ${esDece ? 'md:grid-cols-[auto_minmax(0,1fr)_auto] md:gap-x-6' : ''}`}>
          <div className="flex h-16 items-center"><Logo /></div>
          {esDece && (
            <nav aria-label="Principal" className="col-span-2 row-start-2 flex gap-1 pb-2 md:col-span-1 md:col-start-2 md:row-start-1 md:pb-0">
              {NAVEGACION_DECE.map(({ ruta, texto }) => (
                <Link key={ruta} to={ruta} aria-current={rutaActiva === ruta ? 'page' : undefined}
                  className="inline-flex min-h-11 items-center rounded-xl px-4 py-2 text-base font-bold text-tinta-2 transition-colors hover:bg-hundido hover:text-tinta aria-[current=page]:bg-marca-suave aria-[current=page]:text-marca-oscuro">
                  {texto}
                </Link>
              ))}
            </nav>
          )}
          <div className={`col-start-2 row-start-1 ml-auto flex items-center gap-3 ${esDece ? 'md:col-start-3' : ''}`}>
            <div className="hidden text-right leading-tight sm:block">
              <p className="text-sm font-semibold">{ROL[perfil.rol]}</p>
              <p className="text-xs text-tinta-2">{perfil.estudiante_codigo ?? perfil.docente_codigo ?? 'Unidad Educativa'}</p>
            </div>
            <span className="grid size-9 place-items-center rounded-full bg-marca text-sm font-bold text-white" aria-hidden>{inicial}</span>
            <button type="button" onClick={() => cerrarSesion()} className="min-h-11 rounded-xl px-3 text-sm font-semibold text-tinta-2 hover:bg-hundido hover:text-tinta">
              Salir
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-[120rem] px-4 py-6 sm:px-6 lg:px-10 lg:py-10">{children}</main>
    </div>
  )
}
