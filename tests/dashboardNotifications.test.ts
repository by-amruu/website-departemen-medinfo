import { describe, it, expect } from 'vitest'
import {
  buildDashboardNotifications,
  type NotificationSource,
} from '@/lib/domain/dashboardNotifications'

const base: NotificationSource = {
  today: '2026-04-01',
  isAdmin: true,
  actorId: 'u-admin',
  projects: [
    { id: 'p1', title: 'Video Profil', end_date: '2026-04-04', status: 'BERJALAN', owner_id: 'u-admin' },
    { id: 'p2', title: 'Foto Kegiatan', end_date: '2026-04-02', status: 'BERJALAN', owner_id: 'u-other' },
    { id: 'p3', title: 'Poster Hari Ini', end_date: '2026-04-01', status: 'BERJALAN', owner_id: 'u-other' },
    { id: 'p4', title: 'Jauh', end_date: '2026-04-10', status: 'BERJALAN', owner_id: 'u-admin' },
    { id: 'p5', title: 'Selesai', end_date: '2026-04-04', status: 'SELESAI', owner_id: 'u-admin' },
    { id: 'p6', title: 'Dibatalkan', end_date: '2026-04-04', status: 'DIBATALKAN', owner_id: 'u-admin' },
    { id: 'p7', title: 'Lewat', end_date: '2026-03-31', status: 'BERJALAN', owner_id: 'u-admin' },
  ],
  tasks: [
    { id: 't1', project_id: 'p1', title: 'Storyboard', due_date: '2026-04-01', status: 'TODO', assignee_id: 'u-other' },
    { id: 't2', project_id: 'p1', title: 'Selesai', due_date: '2026-04-02', status: 'SELESAI', assignee_id: 'u-other' },
    { id: 't3', project_id: 'p1', title: 'Editing', due_date: '2026-04-04', status: 'DIKERJAKAN', assignee_id: 'u-admin' },
    { id: 't4', project_id: 'p1', title: 'H-4', due_date: '2026-04-05', status: 'TODO', assignee_id: 'u-admin' },
    { id: 't5', project_id: 'p1', title: 'H-2', due_date: '2026-04-03', status: 'TODO', assignee_id: 'u-admin' },
  ],
  members: [
    { id: 'm1', full_name: 'Ani', birth_month: 4, birth_day: 2, position: 'ANGGOTA', design_done_year: null },
    { id: 'm2', full_name: 'Budi', birth_month: 4, birth_day: 1, position: 'KADEP', design_done_year: null },
    { id: 'm3', full_name: 'Citra', birth_month: 4, birth_day: 2, position: 'ANGGOTA', design_done_year: 2026 },
    { id: 'm4', full_name: 'Dewi', birth_month: 4, birth_day: 3, position: 'ANGGOTA', design_done_year: null },
    { id: 'm5', full_name: 'Eka', birth_month: 2, birth_day: 29, position: 'WAPRESMA', design_done_year: null },
  ],
}

describe('buildDashboardNotifications', () => {
  it('admin melihat semua notifikasi yang jatuh hari ini sesuai aturan H-3/H-1/H-0', () => {
    const items = buildDashboardNotifications(base)
    expect(items.map((i) => i.key).sort()).toEqual(
      [
        'PROJECT_DEADLINE|p1|2026-04-04|3',
        'PROJECT_DEADLINE|p2|2026-04-02|1',
        'PROJECT_DEADLINE|p3|2026-04-01|0',
        'TASK_DEADLINE|t1|2026-04-01|0',
        'TASK_DEADLINE|t3|2026-04-04|3',
        'BIRTHDAY|m1|2026-04-02|1',
        'BIRTHDAY|m2|2026-04-01|0',
      ].sort(),
    )
    expect(items).toHaveLength(7)
    // Terurut berdasarkan tanggal jatuh tempo.
    const dates = items.map((i) => i.due_date)
    expect(dates).toEqual([...dates].sort())
  })

  it('menyertakan tautan modul dan label H-', () => {
    const items = buildDashboardNotifications(base)
    const p1 = items.find((i) => i.key.startsWith('PROJECT_DEADLINE|p1'))!
    expect(p1).toMatchObject({ days_before: 3, href: '/proker/p1', title: 'Deadline proker "Video Profil"' })
    const t1 = items.find((i) => i.key.startsWith('TASK_DEADLINE|t1'))!
    expect(t1).toMatchObject({ days_before: 0, href: '/proker/p1' })
    const b1 = items.find((i) => i.key.startsWith('BIRTHDAY|m1'))!
    expect(b1).toMatchObject({ days_before: 1, href: '/ulang-tahun' })
    expect(b1.title).toContain('Ani')
  })

  it('ulang tahun yang desainnya sudah ditandai selesai tahun ini tidak memicu notifikasi', () => {
    const items = buildDashboardNotifications(base)
    expect(items.some((i) => i.key.startsWith('BIRTHDAY|m3'))).toBe(false)
    // H-2 dan 29 Feb (bukan H-1/H-0) juga tidak masuk.
    expect(items.some((i) => i.key.startsWith('BIRTHDAY|m4'))).toBe(false)
    expect(items.some((i) => i.key.startsWith('BIRTHDAY|m5'))).toBe(false)
  })

  it('non-admin hanya melihat deadline proker/tugas miliknya, tanpa notifikasi ulang tahun', () => {
    const other = buildDashboardNotifications({ ...base, isAdmin: false, actorId: 'u-other' })
    expect(other.map((i) => i.key).sort()).toEqual(
      [
        'PROJECT_DEADLINE|p2|2026-04-02|1',
        'PROJECT_DEADLINE|p3|2026-04-01|0',
        'TASK_DEADLINE|t1|2026-04-01|0',
      ].sort(),
    )
    expect(other.every((i) => i.type !== 'BIRTHDAY')).toBe(true)

    const adminAsMember = buildDashboardNotifications({ ...base, isAdmin: false, actorId: 'u-admin' })
    expect(adminAsMember.map((i) => i.key).sort()).toEqual(
      [
        'PROJECT_DEADLINE|p1|2026-04-04|3',
        'TASK_DEADLINE|t3|2026-04-04|3',
      ].sort(),
    )
  })

  it('tidak ada notifikasi bila tidak ada yang jatuh tempo hari ini', () => {
    const items = buildDashboardNotifications({ ...base, today: '2026-05-20' })
    expect(items).toEqual([])
  })
})
