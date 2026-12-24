import { supabase } from '@/lib/supabase'
import { isValidBirthdayMonthDay } from '@/lib/domain/dates'
import type { BemMember, BemPosition } from '@/lib/types'

function unwrap<T>(result: { data: T | null; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message)
  return result.data as T
}

export interface BemMemberInput {
  full_name: string
  birth_month: number
  birth_day: number
  position: BemPosition
}

function validateInput(input: BemMemberInput): BemMemberInput {
  const full_name = input.full_name.trim()
  if (!full_name) throw new Error('Jenenge durung diisi lho.')
  const birth_month = Number(input.birth_month)
  const birth_day = Number(input.birth_day)
  if (!isValidBirthdayMonthDay(birth_month, birth_day)) {
    throw new Error('Tanggal lan wulan lahire ora pas, coba dicek maning ya.')
  }
  if (!input.position) throw new Error('Jabatan-e durung dipilih.')
  return { full_name, birth_month, birth_day, position: input.position }
}

export async function listBemMembers(): Promise<BemMember[]> {
  return unwrap(
    await supabase
      .from('medinfo_bem_members')
      .select('*')
      .order('full_name', { ascending: true }),
  )
}

export async function createBemMember(input: BemMemberInput): Promise<BemMember> {
  const clean = validateInput(input)
  return unwrap(
    await supabase.from('medinfo_bem_members').insert(clean).select('*').single(),
  )
}

export interface BemMemberPatch {
  full_name?: string
  birth_month?: number
  birth_day?: number
  position?: BemPosition
  design_done_year?: number | null
}

export async function updateBemMember(id: string, patch: BemMemberPatch): Promise<BemMember> {
  const clean: Record<string, unknown> = {}
  if (patch.full_name !== undefined) {
    const full_name = patch.full_name.trim()
    if (!full_name) throw new Error('Jenenge durung diisi lho.')
    clean.full_name = full_name
  }
  if (patch.birth_month !== undefined || patch.birth_day !== undefined) {
    const birth_month = Number(patch.birth_month)
    const birth_day = Number(patch.birth_day)
    if (!isValidBirthdayMonthDay(birth_month, birth_day)) {
      throw new Error('Tanggal lan wulan lahire ora pas, coba dicek maning ya.')
    }
    clean.birth_month = birth_month
    clean.birth_day = birth_day
  }
  if (patch.position !== undefined) clean.position = patch.position
  if (patch.design_done_year !== undefined) clean.design_done_year = patch.design_done_year
  return unwrap(
    await supabase.from('medinfo_bem_members').update(clean).eq('id', id).select('*').single(),
  )
}

export async function deleteBemMember(id: string): Promise<void> {
  const { error } = await supabase.from('medinfo_bem_members').delete().eq('id', id)
  if (error) throw new Error(error.message)
}
