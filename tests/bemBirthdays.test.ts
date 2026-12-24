import { describe, it, expect } from 'vitest'
import {
  rankBemBirthdays,
  upcomingBemBirthdays,
  type BemBirthdayRef,
} from '@/lib/domain/bemBirthdays'

const members: BemBirthdayRef[] = [
  { id: 'u-ani', full_name: 'Ani', birth_month: 4, birth_day: 2, position: 'ANGGOTA', design_done_year: null },
  { id: 'u-budi', full_name: 'Budi', birth_month: 4, birth_day: 10, position: 'KADEP', design_done_year: null },
  { id: 'u-citra', full_name: 'Citra', birth_month: 4, birth_day: 10, position: 'ANGGOTA', design_done_year: null },
  { id: 'u-dewi', full_name: 'Dewi', birth_month: 1, birth_day: 3, position: 'PRESMA', design_done_year: null },
  { id: 'u-rudi', full_name: 'Rudi', birth_month: 2, birth_day: 29, position: 'WAPRESMA', design_done_year: null },
]

describe('rankBemBirthdays', () => {
  it('mengurutkan berdasarkan kedekatan ulang tahun dari hari ini', () => {
    const ranked = rankBemBirthdays(members, '2026-04-01')
    expect(ranked.map((r) => [r.order, r.member.full_name, r.next_date])).toEqual([
      [1, 'Ani', '2026-04-02'],
      [2, 'Budi', '2026-04-10'],
      [3, 'Citra', '2026-04-10'],
      [4, 'Dewi', '2027-01-03'],
      [5, 'Rudi', '2027-02-28'],
    ])
    expect(ranked[0]).toMatchObject({ days_until: 1, design_done: false })
  })

  it('yang berulang tahun hari ini menjadi urutan ke-1', () => {
    const ranked = rankBemBirthdays(members, '2026-04-02')
    expect(ranked[0]).toMatchObject({ order: 1, days_until: 0 })
    expect(ranked[0]!.member.full_name).toBe('Ani')
  })

  it('29 Februari dirayakan 29 Feb pada tahun kabisat', () => {
    const ranked = rankBemBirthdays(members, '2028-02-29')
    expect(ranked[0]).toMatchObject({ order: 1, days_until: 0, next_date: '2028-02-29' })
    expect(ranked[0]!.member.full_name).toBe('Rudi')
  })

  it('menandai desain tahun berjalan yang sudah selesai', () => {
    const withDone: BemBirthdayRef[] = [
      { ...members[0]!, design_done_year: 2026 },
      { ...members[1]!, design_done_year: 2025 },
    ]
    const ranked = rankBemBirthdays(withDone, '2026-04-01')
    expect(ranked.find((r) => r.member.id === 'u-ani')!.design_done).toBe(true)
    expect(ranked.find((r) => r.member.id === 'u-budi')!.design_done).toBe(false)
  })
})

describe('upcomingBemBirthdays', () => {
  it('memfilter 30 hari ke depan dengan mempertahankan urutan aslinya', () => {
    const upcoming = upcomingBemBirthdays(members, '2026-04-01', 30)
    expect(upcoming.map((r) => [r.order, r.member.full_name])).toEqual([
      [1, 'Ani'],
      [2, 'Budi'],
      [3, 'Citra'],
    ])
  })

  it('kosong bila tidak ada yang berulang tahun dalam jendela', () => {
    expect(upcomingBemBirthdays(members, '2026-06-01', 30)).toEqual([])
  })
})
