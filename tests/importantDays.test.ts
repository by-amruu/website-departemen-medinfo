import { describe, it, expect } from 'vitest'
import { upcomingImportantDays, type ImportantDayRef } from '@/lib/domain/importantDays'

const days: ImportantDayRef[] = [
  { id: 'd1', name: 'Hari Buruh', month: 5, day: 1, category: 'NASIONAL' },
  { id: 'd2', name: 'Hari Kartini', month: 4, day: 21, category: 'NASIONAL' },
  { id: 'd3', name: 'Natal', month: 12, day: 25, category: 'INTERNASIONAL' },
  { id: 'd4', name: 'Hari Pendidikan', month: 5, day: 2, category: 'NASIONAL' },
  { id: 'd5', name: 'Hari Kemerdekaan', month: 8, day: 17, category: 'NASIONAL' },
]

describe('upcomingImportantDays', () => {
  it('mengurutkan hari besar dari kejadian terdekat (H-0 lebih dulu)', () => {
    const withToday: ImportantDayRef[] = [
      ...days,
      { id: 'd0', name: 'Hari April Mop', month: 4, day: 1, category: 'INTERNASIONAL' },
    ]
    const upcoming = upcomingImportantDays(withToday, '2026-04-01')
    expect(upcoming.map((u) => [u.day.name, u.days_until, u.next_date])).toEqual([
      ['Hari April Mop', 0, '2026-04-01'],
      ['Hari Kartini', 20, '2026-04-21'],
      ['Hari Buruh', 30, '2026-05-01'],
      ['Hari Pendidikan', 31, '2026-05-02'],
      ['Hari Kemerdekaan', 138, '2026-08-17'],
      ['Natal', 268, '2026-12-25'],
    ])
  })

  it('tanggal yang sudah lewat diarahkan ke tahun berikutnya', () => {
    const upcoming = upcomingImportantDays([days[2]!], '2026-12-26')
    expect(upcoming[0]).toMatchObject({ next_date: '2027-12-25', days_until: 364 })
  })

  it('menangani 29 Februari pada tahun kabisat dan non-kabisat', () => {
    const leapDay: ImportantDayRef[] = [
      { id: 'l1', name: 'Hari Kabisat', month: 2, day: 29, category: 'INTERNASIONAL' },
    ]
    expect(upcomingImportantDays(leapDay, '2026-02-01')[0]).toMatchObject({
      next_date: '2026-02-28',
      days_until: 27,
    })
    expect(upcomingImportantDays(leapDay, '2028-02-01')[0]).toMatchObject({
      next_date: '2028-02-29',
      days_until: 28,
    })
  })

  it('tanggal sama diurutkan berdasarkan nama A-Z', () => {
    const sameDate: ImportantDayRef[] = [
      { id: 's2', name: 'Hari B', month: 6, day: 1, category: 'NASIONAL' },
      { id: 's1', name: 'Hari A', month: 6, day: 1, category: 'NASIONAL' },
    ]
    const upcoming = upcomingImportantDays(sameDate, '2026-04-01')
    expect(upcoming.map((u) => u.day.name)).toEqual(['Hari A', 'Hari B'])
  })
})
