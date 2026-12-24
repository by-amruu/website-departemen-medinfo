import { describe, it, expect } from 'vitest'
import {
  addDays,
  annualDateInYear,
  diffDays,
  formatDayMonthId,
  isValidBirthdayMonthDay,
  isValidDateStr,
  maxDayInMonth,
  nextBirthday,
  wibTime,
  wibToday,
} from '@/lib/domain/dates'

describe('tanggal WIB', () => {
  it('wibToday memakai UTC+7', () => {
    // 2026-04-01 18:30 UTC == 2026-04-02 01:30 WIB
    expect(wibToday(new Date('2026-04-01T18:30:00Z'))).toBe('2026-04-02')
    expect(wibTime(new Date('2026-04-01T18:30:00Z'))).toBe('01:30')
  })

  it('isValidDateStr memvalidasi tanggal kalender', () => {
    expect(isValidDateStr('2026-02-28')).toBe(true)
    expect(isValidDateStr('2026-02-29')).toBe(false)
    expect(isValidDateStr('2024-02-29')).toBe(true)
    expect(isValidDateStr('2026-13-01')).toBe(false)
    expect(isValidDateStr('26-01-01')).toBe(false)
  })

  it('addDays melewati batas bulan/tahun', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2026-03-01', -1)).toBe('2026-02-28')
  })

  it('diffDays menghitung selisih hari', () => {
    expect(diffDays('2026-04-01', '2026-04-04')).toBe(3)
    expect(diffDays('2026-04-04', '2026-04-01')).toBe(-3)
  })

  it('annualDateInYear menangani 29 Februari', () => {
    expect(annualDateInYear(2, 29, 2026)).toBe('2026-02-28')
    expect(annualDateInYear(2, 29, 2028)).toBe('2028-02-29')
  })

  it('formatDayMonthId menampilkan tanggal + bulan tanpa tahun', () => {
    expect(formatDayMonthId(8, 17)).toBe('17 Agustus')
    expect(formatDayMonthId(1, 3)).toBe('3 Januari')
  })
})

describe('tanggal + bulan lahir (tanpa tahun)', () => {
  it('isValidBirthdayMonthDay memvalidasi tanggal per bulan (29 Feb boleh)', () => {
    expect(isValidBirthdayMonthDay(2, 29)).toBe(true)
    expect(isValidBirthdayMonthDay(2, 30)).toBe(false)
    expect(isValidBirthdayMonthDay(4, 30)).toBe(true)
    expect(isValidBirthdayMonthDay(4, 31)).toBe(false)
    expect(isValidBirthdayMonthDay(12, 31)).toBe(true)
    expect(isValidBirthdayMonthDay(0, 1)).toBe(false)
    expect(isValidBirthdayMonthDay(13, 1)).toBe(false)
    expect(isValidBirthdayMonthDay(1, 0)).toBe(false)
  })

  it('maxDayInMonth', () => {
    expect(maxDayInMonth(2)).toBe(29)
    expect(maxDayInMonth(4)).toBe(30)
    expect(maxDayInMonth(1)).toBe(31)
  })

  it('nextBirthday: hari ini, besok, dan sudah lewat', () => {
    expect(nextBirthday(4, 2, '2026-04-02')).toEqual({ next_date: '2026-04-02', days_until: 0 })
    expect(nextBirthday(4, 2, '2026-04-01')).toEqual({ next_date: '2026-04-02', days_until: 1 })
    expect(nextBirthday(4, 2, '2026-04-03')).toEqual({ next_date: '2027-04-02', days_until: 364 })
    expect(nextBirthday(1, 3, '2026-12-28')).toEqual({ next_date: '2027-01-03', days_until: 6 })
  })

  it('nextBirthday menangani 29 Februari', () => {
    expect(nextBirthday(2, 29, '2026-02-27')).toEqual({ next_date: '2026-02-28', days_until: 1 })
    expect(nextBirthday(2, 29, '2026-02-28')).toEqual({ next_date: '2026-02-28', days_until: 0 })
    expect(nextBirthday(2, 29, '2026-03-01')).toEqual({ next_date: '2027-02-28', days_until: 364 })
    expect(nextBirthday(2, 29, '2028-02-01')).toEqual({ next_date: '2028-02-29', days_until: 28 })
    expect(nextBirthday(2, 29, '2028-02-29')).toEqual({ next_date: '2028-02-29', days_until: 0 })
  })
})
