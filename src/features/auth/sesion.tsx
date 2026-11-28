import type { Session } from '@supabase/supabase-js'
import { createContext, use, useEffect, useState, type ReactNode } from 'react'
import { supabase } from '../../lib/supabase'

export type Perfil = { rol: 'estudiante' | 'dece'; estudiante_codigo: string | null }

type EstadoSesion =
  | { estado: 'cargando' }
  | { estado: 'anonimo' }
  | { estado: 'activo'; sesion: Session; perfil: Perfil }

const Contexto = createContext<EstadoSesion>({ estado: 'cargando' })

async function cargarPerfil(sesion: Session | null): Promise<EstadoSesion> {
  if (!sesion) return { estado: 'anonimo' }
  const { data } = await supabase.from('perfiles').select('rol, estudiante_codigo').eq('user_id', sesion.user.id).single()
  if (!data) return { estado: 'anonimo' }
  return { estado: 'activo', sesion, perfil: data as Perfil }
}

export function ProveedorSesion({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<EstadoSesion>({ estado: 'cargando' })

  useEffect(() => {
    let vigente = true
    supabase.auth.getSession().then(({ data }) => cargarPerfil(data.session)).then((e) => vigente && setEstado(e))
    const { data } = supabase.auth.onAuthStateChange((_evento, sesion) => {
      // Diferido: no llamar a Supabase dentro del callback de auth.
      setTimeout(() => cargarPerfil(sesion).then((e) => vigente && setEstado(e)), 0)
    })
    return () => {
      vigente = false
      data.subscription.unsubscribe()
    }
  }, [])

  return <Contexto value={estado}>{children}</Contexto>
}

export function useSesion() {
  return use(Contexto)
}

export function cerrarSesion() {
  return supabase.auth.signOut()
}
