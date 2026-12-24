import { describe, it, expect } from 'vitest'
import { planContentAssignments, designDeadlineFor } from '@/lib/domain/assignments'
import { isValidDriveUrl, isValidHttpUrl } from '@/lib/domain/validation'

describe('assignments', () => {
  const days = [
    { id: 'd1', name: 'Hari Pendidikan Nasional', month: 5, day: 2, category: 'NASIONAL' as const, is_recurring: true },
    { id: 'd2', name: 'Hari Raya Idul Fitri', month: 3, day: 20, category: 'NASIONAL' as const, is_recurring: true },
  ]

  it('merencanakan penugasan konten tahunan hanya untuk yang belum ada', () => {
    const planned = planContentAssignments(days, 2026, ['d1'])
    expect(planned).toEqual([
      { important_day_id: 'd2', year: 2026, post_date: '2026-03-20', design_deadline: '2026-03-18', status: 'BELUM_DITUGASKAN' },
    ])
  })

  it('deadline desain default H-2', () => {
    expect(designDeadlineFor('2026-05-02')).toBe('2026-04-30')
    expect(designDeadlineFor('2026-03-01')).toBe('2026-02-27')
  })
})

describe('validation', () => {
  it('DRIVE', () => {
    expect(isValidDriveUrl('https://drive.google.com/drive/folders/abc')).toBe(true)
    expect(isValidDriveUrl('https://docs.google.com/document/d/abc/edit')).toBe(true)
    expect(isValidDriveUrl('http://drive.google.com/x')).toBe(false)
    expect(isValidDriveUrl('https://drive.google.com.evil.com/x')).toBe(false)
    expect(isValidDriveUrl('https://example.com/x')).toBe(false)
    expect(isValidDriveUrl('javascript:alert(1)')).toBe(false)
  })

  it('HTTP umum', () => {
    expect(isValidHttpUrl('https://www.instagram.com/p/abc')).toBe(true)
    expect(isValidHttpUrl('https://www.canva.com/design/abc')).toBe(true)
    expect(isValidHttpUrl('ftp://example.com')).toBe(false)
    expect(isValidHttpUrl('bukan-url')).toBe(false)
  })
})
