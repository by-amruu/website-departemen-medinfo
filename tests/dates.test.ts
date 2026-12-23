import { describe, it, expect } from 'vitest'
import {
  addDays,
  annualDateInYear,
  birthdayInYear,
  diffDays,
  isValidDateStr,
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

  it('birthdayInYear menangani 29 Februari', () => {
    expect(birthdayInYear('2000-02-29', 2026)).toBe('2026-02-28')
    expect(birthdayInYear('2000-02-29', 2028)).toBe('2028-02-29')
    expect(birthdayInYear('2001-08-17', 2026)).toBe('2026-08-17')
  })

  it('annualDateInYear menangani 29 Februari', () => {
    expect(annualDateInYear(2, 29, 2026)).toBe('2026-02-28')
    expect(annualDateInYear(2, 29, 2028)).toBe('2028-02-29')
  })
})
