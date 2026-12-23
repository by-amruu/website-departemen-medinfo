import { supabase } from '@/lib/supabase'
import type { BirthdayTask, BirthdayTaskStatus, Profile } from '@/lib/types'
import { planBirthdayTasks, upcomingBirthdays, type UpcomingBirthday } from '@/lib/domain/assignments'
import { canTransitionBirthday } from '@/lib/domain/workflow'
import { isValidHttpUrl } from '@/lib/domain/validation'

function unwrap<T>(result: { data: T | null; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message)
  return result.data as T
}

export interface BirthdayTaskWithProfile extends BirthdayTask {
  birthday_user: Pick<Profile, 'id' | 'name' | 'birth_date'>
}

export async function listBirthdayTasks(year?: number): Promise<BirthdayTaskWithProfile[]> {
  let query = supabase
    .from('medinfo_birthday_tasks')
    .select('*, birthday_user:medinfo_profiles!medinfo_birthday_tasks_birthday_user_id_fkey(id, name, birth_date)')
    .order('year', { ascending: false })
  if (year) query = query.eq('year', year)
  return unwrap(await query)
}

/** Membuat tugas ulang tahun tahunan untuk semua anggota aktif yang belum punya entri di tahun tsb. */
export async function generateBirthdayTasks(year: number): Promise<{ created: number }> {
  const profiles = unwrap(
    await supabase.from('medinfo_profiles').select('id, birth_date, is_active'),
  ) as Pick<Profile, 'id' | 'birth_date' | 'is_active'>[]
  const existing = unwrap(
    await supabase.from('medinfo_birthday_tasks').select('birthday_user_id').eq('year', year),
  ) as { birthday_user_id: string }[]
  const planned = planBirthdayTasks(
    profiles,
    year,
    existing.map((e) => e.birthday_user_id),
  )
  if (planned.length === 0) return { created: 0 }
  const { error } = await supabase.from('medinfo_birthday_tasks').insert(planned)
  if (error) throw new Error(error.message)
  return { created: planned.length }
}

export interface BirthdayTaskPatch {
  assignee_id?: string | null
  status?: BirthdayTaskStatus
  asset_link?: string | null
  notes?: string | null
}

export async function updateBirthdayTask(id: string, patch: BirthdayTaskPatch): Promise<BirthdayTask> {
  if (patch.status) {
    const current = unwrap(
      await supabase.from('medinfo_birthday_tasks').select('*').eq('id', id).single(),
    ) as BirthdayTask
    if (!canTransitionBirthday(current.status, patch.status)) {
      throw new Error(`Status tidak dapat berpindah dari ${current.status} ke ${patch.status}`)
    }
  }
  if (patch.asset_link && !isValidHttpUrl(patch.asset_link)) {
    throw new Error('Tautan aset tidak valid')
  }
  return unwrap(await supabase.from('medinfo_birthday_tasks').update(patch).eq('id', id).select('*').single())
}

export async function deleteBirthdayTask(id: string): Promise<void> {
  const { error } = await supabase.from('medinfo_birthday_tasks').delete().eq('id', id)
  if (error) throw new Error(error.message)
}

/** Ulang tahun terdekat (default 30 hari ke depan) dari data anggota aktif. */
export async function listUpcomingBirthdays(today: string, windowDays = 30): Promise<UpcomingBirthday[]> {
  const profiles = unwrap(
    await supabase.from('medinfo_profiles').select('id, name, birth_date, is_active').eq('is_active', true),
  ) as Pick<Profile, 'id' | 'name' | 'birth_date' | 'is_active'>[]
  return upcomingBirthdays(profiles, today, windowDays)
}
