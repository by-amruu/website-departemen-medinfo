import { supabase } from '@/lib/supabase'
import type { Profile } from '@/lib/types'

function unwrap<T>(result: { data: T | null; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message)
  return result.data as T
}

export async function listProfiles(includeInactive = true): Promise<Profile[]> {
  let query = supabase.from('medinfo_profiles').select('*').order('name', { ascending: true })
  if (!includeInactive) query = query.eq('is_active', true)
  return unwrap(await query)
}

export async function getProfile(id: string): Promise<Profile> {
  return unwrap(await supabase.from('medinfo_profiles').select('*').eq('id', id).single())
}
