import type { ReactNode } from 'react'
import { cerrarSesion, useSesion } from '../features/auth/sesion'
import { Boton } from './ui'

export function Marco({ children }: { children: ReactNode }) {
  const sesion = useSesion()
  const rol = sesion.estado === 'activo' ? sesion.perfil.rol : null
  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-10 border-b border-linea bg-superficie/80 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2">
            <span aria-hidden className="grid size-7 place-items-center rounded-lg bg-acento text-xs font-bold text-white">OVP</span>
            <span className="font-semibold tracking-tight">OVP Digital</span>
            {rol && <span className="ml-2 hidden text-sm text-tinta-2 sm:inline">{rol === 'dece' ? 'Consejería estudiantil (DECE)' : 'Estudiante'}</span>}
          </div>
          {rol && <Boton variante="fantasma" onClick={() => cerrarSesion()}>Cerrar sesión</Boton>}
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">{children}</main>
      <footer className="mx-auto max-w-5xl px-4 pb-8 text-xs text-tinta-3 sm:px-6">
        Demo con datos 100 % sintéticos · Hackathon EduTech 2026 · Equipo Kickoff
      </footer>
    </div>
  )
}
