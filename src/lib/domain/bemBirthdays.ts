import { nextBirthday } from './dates'
import type { BemPosition } from '../types'

export interface BemBirthdayRef {
  id: string
  full_name: string
  birth_month: number
  birth_day: number
  position: BemPosition | null
  design_done_year: number | null
}

export interface RankedBirthday<T extends BemBirthdayRef = BemBirthdayRef> {
  member: T
  /** Urutan ke-berapa berdasarkan kedekatan ulang tahun dari hari ini (1 = paling dekat). */
  order: number
  /** Tanggal ulang tahun berikutnya (YYYY-MM-DD). */
  next_date: string
  /** Selisih hari dari hari ini (0 = hari ini). */
  days_until: number
  /** Apakah desain ucapan untuk tahun berjalan sudah ditandai selesai. */
  design_done: boolean
}

/**
 * Mengurutkan seluruh anggota BEM berdasarkan kedekatan ulang tahun dari `today`.
 * - Ulang tahun hari ini = Urutan ke-1, besok ke-2, dst. (dihitung ulang tiap hari).
 * - Tanggal sama diurutkan berdasarkan nama lengkap (A-Z) lalu id.
 * - 29 Feb dirayakan 28 Feb pada tahun non-kabisat.
 */
export function rankBemBirthdays<T extends BemBirthdayRef>(members: T[], today: string): RankedBirthday<T>[] {
  const currentYear = Number(today.slice(0, 4))
  const decorated = members.map((member) => {
    const { next_date, days_until } = nextBirthday(member.birth_month, member.birth_day, today)
    return {
      member,
      next_date,
      days_until,
      design_done: member.design_done_year === currentYear,
    }
  })
  decorated.sort(
    (a, b) =>
      a.days_until - b.days_until ||
      a.member.full_name.localeCompare(b.member.full_name, 'id', { sensitivity: 'base' }) ||
      a.member.id.localeCompare(b.member.id),
  )
  return decorated.map((item, index) => ({ ...item, order: index + 1 }))
}

/** Anggota BEM yang berulang tahun dalam `windowDays` ke depan (termasuk hari ini), dengan urutan aslinya. */
export function upcomingBemBirthdays<T extends BemBirthdayRef>(
  members: T[],
  today: string,
  windowDays = 30,
): RankedBirthday<T>[] {
  return rankBemBirthdays(members, today).filter((item) => item.days_until <= windowDays)
}
