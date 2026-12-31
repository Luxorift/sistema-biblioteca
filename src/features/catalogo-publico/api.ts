import { supabase } from '@/lib/supabase'

export interface LibroPublico {
  id: number
  titulo: string
  tipo: string
  categoria: string | null
  editorial: string | null
  anio: number | null
  autores: string[]
  copias: number
  disponibles: number
}

/** Null si el administrador apagó la consulta sin cuenta. */
export async function obtenerCatalogoPublico(): Promise<LibroPublico[] | null> {
  const { data, error } = await supabase.rpc('catalogo_publico')
  if (error) throw error
  return data as LibroPublico[] | null
}
