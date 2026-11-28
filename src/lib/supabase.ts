import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const claveAnonima = import.meta.env.VITE_SUPABASE_ANON_KEY

if (!url || !claveAnonima) {
  throw new Error('Faltan VITE_SUPABASE_URL o VITE_SUPABASE_ANON_KEY. Copia .env.example a .env.local.')
}

// Solo la clave anónima: los permisos los decide RLS en la base de datos.
export const supabase = createClient(url, claveAnonima)
