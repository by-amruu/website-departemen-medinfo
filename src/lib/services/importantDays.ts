import { supabase } from '@/lib/supabase'
import type {
  ContentAssignment,
  ContentStatus,
  DayCategory,
  ImportantDay,
} from '@/lib/types'
import { planContentAssignments } from '@/lib/domain/assignments'
import { canTransitionContent } from '@/lib/domain/workflow'
import { isValidHttpUrl } from '@/lib/domain/validation'

function unwrap<T>(result: { data: T | null; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message)
  return result.data as T
}

export interface ImportantDayInput {
  name: string
  month: number
  day: number
  category: DayCategory
  is_recurring?: boolean
  description?: string | null
}

export async function listImportantDays(): Promise<ImportantDay[]> {
  return unwrap(
    await supabase
      .from('medinfo_important_days')
      .select('*')
      .order('month', { ascending: true })
      .order('day', { ascending: true }),
  )
}

export async function createImportantDay(input: ImportantDayInput): Promise<ImportantDay> {
  return unwrap(
    await supabase
      .from('medinfo_important_days')
      .insert({ ...input, name: input.name.trim() })
      .select('*')
      .single(),
  )
}

export async function updateImportantDay(id: string, patch: Partial<ImportantDayInput>): Promise<ImportantDay> {
  const clean = { ...patch }
  if (typeof clean.name === 'string') clean.name = clean.name.trim()
  return unwrap(await supabase.from('medinfo_important_days').update(clean).eq('id', id).select('*').single())
}

export async function deleteImportantDay(id: string): Promise<void> {
  const { error } = await supabase.from('medinfo_important_days').delete().eq('id', id)
  if (error) throw new Error(error.message)
}

export interface ContentAssignmentWithDay extends ContentAssignment {
  important_days: Pick<ImportantDay, 'id' | 'name' | 'month' | 'day' | 'category'>
}

export async function listContentAssignments(year?: number): Promise<ContentAssignmentWithDay[]> {
  let query = supabase
    .from('medinfo_content_assignments')
    .select('*, important_days:medinfo_important_days(id, name, month, day, category)')
    .order('post_date', { ascending: true, nullsFirst: false })
  if (year) query = query.eq('year', year)
  return unwrap(await query)
}

/** Membuat assignment untuk semua hari besar yang belum punya entri di tahun tsb. */
export async function generateContentAssignments(year: number): Promise<{ created: number }> {
  const days = await listImportantDays()
  const existing = unwrap(
    await supabase.from('medinfo_content_assignments').select('important_day_id').eq('year', year),
  ) as { important_day_id: string }[]
  const planned = planContentAssignments(
    days.filter((d) => d.is_recurring),
    year,
    existing.map((e) => e.important_day_id),
  )
  if (planned.length === 0) return { created: 0 }
  const { error } = await supabase.from('medinfo_content_assignments').insert(planned)
  if (error) throw new Error(error.message)
  return { created: planned.length }
}

export interface ContentAssignmentPatch {
  assignee_id?: string | null
  design_deadline?: string | null
  post_date?: string | null
  status?: ContentStatus
  asset_link?: string | null
  ig_link?: string | null
  notes?: string | null
}

export async function updateContentAssignment(
  id: string,
  patch: ContentAssignmentPatch,
): Promise<ContentAssignment> {
  const current = unwrap(
    await supabase.from('medinfo_content_assignments').select('*').eq('id', id).single(),
  ) as ContentAssignment

  const clean: Record<string, unknown> = { ...patch }
  if (patch.status && patch.status !== current.status) {
    if (!canTransitionContent(current.status, patch.status)) {
      throw new Error(`Status tidak dapat berpindah dari ${current.status} ke ${patch.status}`)
    }
    // Konsistensi: memberi assignee pada status BELUM_DITUGASKAN otomatis menandai DITUGASKAN.
    if (
      patch.status === 'BELUM_DITUGASKAN' &&
      (patch.assignee_id ?? current.assignee_id)
    ) {
      clean.status = 'DITUGASKAN'
    }
  } else if (
    current.status === 'BELUM_DITUGASKAN' &&
    (patch.assignee_id ?? current.assignee_id) &&
    patch.status === undefined
  ) {
    clean.status = 'DITUGASKAN'
  }
  if (patch.assignee_id === null && patch.status === undefined) {
    clean.status = 'BELUM_DITUGASKAN'
  }
  if (patch.asset_link && !isValidHttpUrl(patch.asset_link)) {
    throw new Error('Tautan aset tidak valid')
  }
  if (patch.ig_link && !isValidHttpUrl(patch.ig_link)) {
    throw new Error('Tautan posting Instagram tidak valid')
  }
  return unwrap(
    await supabase.from('medinfo_content_assignments').update(clean).eq('id', id).select('*').single(),
  )
}

export async function deleteContentAssignment(id: string): Promise<void> {
  const { error } = await supabase.from('medinfo_content_assignments').delete().eq('id', id)
  if (error) throw new Error(error.message)
}
