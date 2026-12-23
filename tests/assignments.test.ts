import { describe, it, expect } from 'vitest'
import { planContentAssignments, planBirthdayTasks, upcomingBirthdays, designDeadlineFor } from '@/lib/domain/assignments'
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

  it('merencanakan tugas ulang tahun hanya untuk anggota aktif dengan tanggal lahir', () => {
    const planned = planBirthdayTasks(
      [
        { id: 'u1', birth_date: '2000-02-29', is_active: true },
        { id: 'u2', birth_date: null, is_active: true },
        { id: 'u3', birth_date: '2001-01-01', is_active: false },
        { id: 'u4', birth_date: '2001-01-01', is_active: true },
      ],
      2026,
      ['u4'],
    )
    expect(planned).toEqual([{ birthday_user_id: 'u1', year: 2026, status: 'DITUGASKAN' }])
  })

  it('upcomingBirthdays mengurutkan yang terdekat dan melewati tahun berikutnya', () => {
    const members = [
      { id: 'u1', name: 'Budi', birth_date: '1990-04-10', is_active: true },
      { id: 'u2', name: 'Ani', birth_date: '2001-04-02', is_active: true },
      { id: 'u3', name: 'Rudi', birth_date: '2000-02-29', is_active: true },
      { id: 'u4', name: 'Nonaktif', birth_date: '2000-04-03', is_active: false },
    ]
    // 2026 bukan tahun kabisat → Rudi dirayakan 28 Feb (sudah lewat) → berikutnya 28 Feb 2027 di luar window
    const result = upcomingBirthdays(members, '2026-04-01', 30)
    expect(result.map((r) => r.name)).toEqual(['Ani', 'Budi'])
    expect(result[0]).toMatchObject({ next_date: '2026-04-02', days_until: 1, age: 25 })
    expect(result[1]).toMatchObject({ next_date: '2026-04-10', days_until: 9, age: 36 })
  })

  it('upcomingBirthdays mendeteksi hari ini dan des 2026 menuju jan 2027', () => {
    const members = [
      { id: 'u2', name: 'Ani', birth_date: '2001-04-02', is_active: true },
      { id: 'u5', name: 'Dewi', birth_date: '2000-01-03', is_active: true },
    ]
    const today = upcomingBirthdays(members, '2026-04-02', 7)
    expect(today[0]).toMatchObject({ name: 'Ani', days_until: 0, age: 25 })
    const wrap = upcomingBirthdays(members, '2026-12-28', 10)
    expect(wrap[0]).toMatchObject({ name: 'Dewi', next_date: '2027-01-03', days_until: 6, age: 27 })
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
