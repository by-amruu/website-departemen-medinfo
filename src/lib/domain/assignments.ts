import { addDays, annualDateInYear } from './dates'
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
