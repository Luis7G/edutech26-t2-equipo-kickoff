import type { Session } from '@supabase/supabase-js'
import { createContext, use, useEffect, useState, type ReactNode } from 'react'
import { supabase } from '../../lib/supabase'

export type Perfil = { rol: 'estudiante' | 'dece' | 'docente'; estudiante_codigo: string | null; docente_codigo: string | null; email: string }

type EstadoSesion =
  | { estado: 'cargando' }
  | { estado: 'anonimo' }
  | { estado: 'activo'; sesion: Session; perfil: Perfil }

const Contexto = createContext<EstadoSesion>({ estado: 'cargando' })

/** Devuelve null si la consulta falla por red: así no se expulsa a un usuario con sesión válida. */
async function cargarPerfil(sesion: Session | null): Promise<EstadoSesion | null> {
  if (!sesion) return { estado: 'anonimo' }
  const { data, error } = await supabase.from('perfiles').select('rol, estudiante_codigo, docente_codigo').eq('user_id', sesion.user.id).maybeSingle()
  if (error) return null
  if (!data) return { estado: 'anonimo' }
  return { estado: 'activo', sesion, perfil: { ...data, email: sesion.user.email ?? '' } as Perfil }
}

export function ProveedorSesion({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<EstadoSesion>({ estado: 'cargando' })

  useEffect(() => {
    let vigente = true
    let ultimoPedido = 0
    let usuarioActual: string | null = null

    function aplicar(sesion: Session | null) {
      const pedido = ++ultimoPedido
      usuarioActual = sesion?.user.id ?? null
      cargarPerfil(sesion).then((e) => {
        // Ignora respuestas viejas (por ejemplo, cerrar sesión y entrar con otro usuario rápido).
        if (!vigente || pedido !== ultimoPedido) return
        if (e) setEstado(e)
        else setEstado((previo) => (previo.estado === 'cargando' ? { estado: 'anonimo' } : previo))
      })
    }

    supabase.auth.getSession().then(({ data }) => aplicar(data.session))
    const { data } = supabase.auth.onAuthStateChange((evento, sesion) => {
      // Renovar el token no cambia el usuario: no hace falta recargar el perfil.
      if (evento === 'TOKEN_REFRESHED' && sesion?.user.id === usuarioActual) return
      if (evento === 'INITIAL_SESSION') return
      // Diferido: no llamar a Supabase dentro del callback de auth.
      setTimeout(() => aplicar(sesion), 0)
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
