import { addDays, annualDateInYear, birthdayInYear } from './dates'
import type { DayCategory } from '../types'

export interface ImportantDayRef {
  id: string
  name: string
  month: number
  day: number
  category: DayCategory
  is_recurring: boolean
}

export interface PlannedContentAssignment {
  important_day_id: string
  year: number
  post_date: string
  design_deadline: string
  status: 'BELUM_DITUGASKAN'
}

/** Deadline desain default: H-2 sebelum tanggal posting. */
export const DEFAULT_DESIGN_LEAD_DAYS = 2

export function designDeadlineFor(postDate: string, leadDays = DEFAULT_DESIGN_LEAD_DAYS): string {
  return addDays(postDate, -leadDays)
}

/**
 * Merencanakan penugasan konten tahunan untuk hari besar yang belum punya entri di tahun tsb.
 * `existingDayIds` = important_day_id yang sudah punya assignment pada tahun tersebut.
 */
export function planContentAssignments(
  days: ImportantDayRef[],
  year: number,
  existingDayIds: Iterable<string>,
): PlannedContentAssignment[] {
  const existing = new Set(existingDayIds)
  const planned: PlannedContentAssignment[] = []
  for (const day of days) {
    if (existing.has(day.id)) continue
    const postDate = annualDateInYear(day.month, day.day, year)
    planned.push({
      important_day_id: day.id,
      year,
      post_date: postDate,
      design_deadline: designDeadlineFor(postDate),
      status: 'BELUM_DITUGASKAN',
    })
  }
  return planned
}

export interface BirthdayMemberRef {
  id: string
  birth_date: string | null
  is_active: boolean
}

export interface PlannedBirthdayTask {
  birthday_user_id: string
  year: number
  status: 'DITUGASKAN'
}

/**
 * Merencanakan tugas ulang tahun tahunan untuk anggota aktif yang punya tanggal lahir
 * dan belum punya entri di tahun tersebut.
 */
export function planBirthdayTasks(
  members: BirthdayMemberRef[],
  year: number,
  existingBirthdayUserIds: Iterable<string>,
): PlannedBirthdayTask[] {
  const existing = new Set(existingBirthdayUserIds)
  const planned: PlannedBirthdayTask[] = []
  for (const m of members) {
    if (!m.is_active || !m.birth_date) continue
    if (existing.has(m.id)) continue
    planned.push({ birthday_user_id: m.id, year, status: 'DITUGASKAN' })
  }
  return planned
}

export interface UpcomingBirthday {
  profileId: string
  name: string
  birth_date: string
  /** Tanggal ulang tahun berikutnya (YYYY-MM-DD). */
  next_date: string
  /** Selisih hari dari hari ini (0 = hari ini). */
  days_until: number
  /** Usia yang akan dirayakan. */
  age: number
}

/** Daftar ulang tahun dalam `windowDays` ke depan (termasuk hari ini), terurut terdekat. */
export function upcomingBirthdays(
  members: { id: string; name: string; birth_date: string | null; is_active: boolean }[],
  today: string,
  windowDays = 30,
): UpcomingBirthday[] {
  const [ty, tm, td] = today.split('-').map(Number) as [number, number, number]
  const startUtc = Date.UTC(ty, tm - 1, td)
  const result: UpcomingBirthday[] = []

  for (const m of members) {
    if (!m.is_active || !m.birth_date) continue
    let next = birthdayInYear(m.birth_date, ty)
    if (next < today) next = birthdayInYear(m.birth_date, ty + 1)
    const [ny, nm, nd] = next.split('-').map(Number) as [number, number, number]
    const daysUntil = Math.round((Date.UTC(ny, nm - 1, nd) - startUtc) / 86_400_000)
    if (daysUntil < 0 || daysUntil > windowDays) continue
    const birthYear = Number(m.birth_date.slice(0, 4))
    result.push({
      profileId: m.id,
      name: m.name,
      birth_date: m.birth_date,
      next_date: next,
      days_until: daysUntil,
      age: ny - birthYear,
    })
  }

  return result.sort((a, b) => a.days_until - b.days_until || a.name.localeCompare(b.name))
}
