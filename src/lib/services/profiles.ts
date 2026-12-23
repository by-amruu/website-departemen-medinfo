import { supabase } from '@/lib/supabase'
import type { Profile, Role } from '@/lib/types'
import { normalizePhoneWa } from '@/lib/domain/phone'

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

export interface OwnProfilePatch {
  name?: string
  phone_wa?: string | null
  birth_date?: string | null
}

export async function updateOwnProfile(userId: string, patch: OwnProfilePatch): Promise<Profile> {
  const clean: Record<string, unknown> = {}
  if (patch.name !== undefined) {
    const name = patch.name.trim()
    if (!name) throw new Error('Nama tidak boleh kosong')
    clean.name = name
  }
  if (patch.phone_wa !== undefined) {
    if (patch.phone_wa === null || patch.phone_wa === '') clean.phone_wa = null
    else {
      const phone = normalizePhoneWa(patch.phone_wa)
      if (!phone) throw new Error('Nomor WhatsApp tidak valid (contoh: 081234567890)')
      clean.phone_wa = phone
    }
  }
  if (patch.birth_date !== undefined) {
    clean.birth_date = patch.birth_date || null
  }
  return unwrap(
    await supabase.from('medinfo_profiles').update(clean).eq('id', userId).select('*').single(),
  )
}

export interface AdminMemberPatch {
  role?: Role
  is_active?: boolean
  name?: string
  phone_wa?: string | null
  birth_date?: string | null
}

/** Hanya Presma/Wapresma/Kadep (dijaga juga oleh RLS + guard trigger). */
export async function adminUpdateMember(memberId: string, patch: AdminMemberPatch): Promise<Profile> {
  const clean: Record<string, unknown> = { ...patch }
  if (patch.name !== undefined) clean.name = patch.name.trim()
  if (patch.phone_wa !== undefined) {
    if (patch.phone_wa === null || patch.phone_wa === '') clean.phone_wa = null
    else {
      const phone = normalizePhoneWa(patch.phone_wa)
      if (!phone) throw new Error('Nomor WhatsApp tidak valid')
      clean.phone_wa = phone
    }
  }
  if (patch.birth_date !== undefined) clean.birth_date = patch.birth_date || null
  return unwrap(
    await supabase.from('medinfo_profiles').update(clean).eq('id', memberId).select('*').single(),
  )
}

export interface CreateMemberPayload {
  name: string
  email: string
  password: string
  role: Role
  phone_wa?: string | null
  birth_date?: string | null
}

/** Memanggil endpoint server untuk mendaftarkan akun Medinfo baru (butuh sesi admin). */
export async function createMemberAccount(payload: CreateMemberPayload): Promise<Profile> {
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession()
  if (sessionError || !sessionData.session) throw new Error('Sesi tidak valid')
  const response = await fetch('/api/members/create', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${sessionData.session.access_token}`,
    },
    body: JSON.stringify(payload),
  })
  const result = (await response.json()) as { member?: Profile; error?: string }
  if (!response.ok || !result.member) {
    throw new Error(result.error ?? 'Gagal membuat akun anggota')
  }
  return result.member
}

export interface ImportApiResult {
  total_rows: number
  created: number
  failed: number
  credentials: { row: number; name: string; email: string; role: string; password: string }[]
  failures: { row: number; message: string }[]
}

/** Memanggil endpoint server untuk impor anggota dari CSV (butuh sesi admin). */
export async function importMembersCsv(csv: string, defaultPassword?: string): Promise<ImportApiResult> {
  const { data: sessionData, error: sessionError } = await supabase.auth.getSession()
  if (sessionError || !sessionData.session) throw new Error('Sesi tidak valid')
  const response = await fetch('/api/members/import', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${sessionData.session.access_token}`,
    },
    body: JSON.stringify({ csv, defaultPassword: defaultPassword || undefined }),
  })
  const payload = (await response.json()) as ImportApiResult & { error?: string }
  if (!response.ok) throw new Error(payload.error ?? 'Gagal mengimpor anggota')
  return payload
}
