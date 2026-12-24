import { nextBirthday } from './dates'
import type { DayCategory } from '../types'

export interface ImportantDayRef {
  id: string
  name: string
  month: number
  day: number
  category: DayCategory
}

export interface UpcomingImportantDay<T extends ImportantDayRef = ImportantDayRef> {
  day: T
  /** Tanggal kejadian terdekat (YYYY-MM-DD). */
  next_date: string
  /** Selisih hari dari `today` (0 = hari ini). */
  days_until: number
}

/**
 * Mengurutkan hari besar berdasarkan kejadian terdekat dari `today` (WIB).
 * - Kejadian hari ini = H-0 (paling urgen), besok H-1, dst.
 * - Tanggal yang sama diurutkan berdasarkan nama A-Z lalu id.
 * - 29 Feb diperingati 28 Feb pada tahun non-kabisat (mengikuti `nextBirthday`).
 */
export function upcomingImportantDays<T extends ImportantDayRef>(
  days: T[],
  today: string,
): UpcomingImportantDay<T>[] {
  return days
    .map((day) => {
      const { next_date, days_until } = nextBirthday(day.month, day.day, today)
      return { day, next_date, days_until }
    })
    .sort(
      (a, b) =>
        a.days_until - b.days_until ||
        a.day.name.localeCompare(b.day.name, 'id') ||
        a.day.id.localeCompare(b.day.id),
    )
}
