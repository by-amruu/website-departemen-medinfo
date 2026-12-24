import { supabase } from '@/lib/supabase'
import type { DriveLink } from '@/lib/types'
import { isValidDriveUrl, normalizeUrl } from '@/lib/domain/validation'

function unwrap<T>(result: { data: T | null; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message)
  return result.data as T
}

export interface DriveLinkInput {
  title: string
  url: string
  category?: string
  project_id?: string | null
  description?: string | null
}

export interface DriveLinkFilter {
  category?: string
  projectId?: string
  search?: string
}

export async function listDriveLinks(filter: DriveLinkFilter = {}): Promise<DriveLink[]> {
  let query = supabase.from('medinfo_drive_links').select('*').order('created_at', { ascending: false })
  if (filter.category) query = query.eq('category', filter.category)
  if (filter.projectId) query = query.eq('project_id', filter.projectId)
  if (filter.search?.trim()) {
    const term = filter.search.trim().replace(/[%,()]/g, ' ').trim()
    if (term) query = query.or(`title.ilike.%${term}%,description.ilike.%${term}%`)
  }
  return unwrap(await query)
}

export async function createDriveLink(input: DriveLinkInput): Promise<DriveLink> {
  if (!isValidDriveUrl(input.url)) {
    throw new Error('URL harus berupa tautan Google Drive/Docs yang diawali https://.')
  }
  const { data: userData, error: userError } = await supabase.auth.getUser()
  if (userError || !userData.user) throw new Error('Sesi sudah tidak berlaku. Silakan masuk lagi ya.')
  return unwrap(
    await supabase
      .from('medinfo_drive_links')
      .insert({
        title: input.title.trim(),
        url: normalizeUrl(input.url),
        category: (input.category || 'UMUM').trim() || 'UMUM',
        project_id: input.project_id ?? null,
        description: input.description?.trim() || null,
        created_by: userData.user.id,
      })
      .select('*')
      .single(),
  )
}

export async function updateDriveLink(id: string, patch: Partial<DriveLinkInput>): Promise<DriveLink> {
  const clean: Record<string, unknown> = { ...patch }
  if (typeof patch.title === 'string') clean.title = patch.title.trim()
  if (patch.url !== undefined) {
    if (!isValidDriveUrl(patch.url)) {
      throw new Error('URL harus berupa tautan Google Drive/Docs yang diawali https://.')
    }
    clean.url = normalizeUrl(patch.url)
  }
  if (typeof patch.category === 'string') clean.category = patch.category.trim() || 'UMUM'
  if (typeof patch.description === 'string') clean.description = patch.description.trim() || null
  return unwrap(await supabase.from('medinfo_drive_links').update(clean).eq('id', id).select('*').single())
}

export async function deleteDriveLink(id: string): Promise<void> {
  const { error } = await supabase.from('medinfo_drive_links').delete().eq('id', id)
  if (error) throw new Error(error.message)
}
