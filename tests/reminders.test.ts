import { describe, it, expect } from 'vitest'
import { buildReminderJobs, type ReminderRule, type ReminderSource } from '@/lib/domain/reminders'

const rules: ReminderRule[] = [
  { event_type: 'PROJECT_DEADLINE', days_before: 3, enabled: true },
  { event_type: 'PROJECT_DEADLINE', days_before: 1, enabled: true },
  { event_type: 'PROJECT_DEADLINE', days_before: 0, enabled: true },
  { event_type: 'TASK_DEADLINE', days_before: 3, enabled: true },
  { event_type: 'TASK_DEADLINE', days_before: 1, enabled: true },
  { event_type: 'TASK_DEADLINE', days_before: 0, enabled: true },
  { event_type: 'CONTENT', days_before: 3, enabled: true },
  { event_type: 'CONTENT', days_before: 1, enabled: true },
  { event_type: 'BIRTHDAY', days_before: 1, enabled: true },
  { event_type: 'BIRTHDAY', days_before: 0, enabled: true },
]

const source: ReminderSource = {
  profiles: [
    { id: 'u-budi', name: 'Budi', birth_date: '1990-04-10', is_active: true, phone_wa: '6281234567890' },
    { id: 'u-ani', name: 'Ani', birth_date: '2001-04-02', is_active: true, phone_wa: '6281200000001' },
    { id: 'u-off', name: 'Off', birth_date: '2000-01-01', is_active: false, phone_wa: '6281200000002' },
    { id: 'u-nophone', name: 'Tanpa HP', birth_date: '2000-01-01', is_active: true, phone_wa: null },
  ],
  projects: [
    { id: 'p1', title: 'Video Profil', end_date: '2026-04-04', status: 'BERJALAN', owner_id: 'u-budi' },
    { id: 'p2', title: 'Nonaktif', end_date: '2026-04-02', status: 'BERJALAN', owner_id: 'u-off' },
    { id: 'p3', title: 'Tanpa HP', end_date: '2026-04-04', status: 'BERJALAN', owner_id: 'u-nophone' },
    { id: 'p4', title: 'Selesai', end_date: '2026-04-04', status: 'SELESAI', owner_id: 'u-budi' },
    { id: 'p5', title: 'Jauh', end_date: '2026-04-10', status: 'BERJALAN', owner_id: 'u-budi' },
    { id: 'p6', title: 'Lewat', end_date: '2026-03-31', status: 'BERJALAN', owner_id: 'u-budi' },
  ],
  tasks: [
    { id: 't1', project_id: 'p1', title: 'Storyboard', due_date: '2026-04-01', status: 'TODO', assignee_id: 'u-ani' },
    { id: 't2', project_id: 'p1', title: 'Sudah Selesai', due_date: '2026-04-01', status: 'SELESAI', assignee_id: 'u-ani' },
    { id: 't3', project_id: 'p1', title: 'Editing', due_date: '2026-04-02', status: 'DIKERJAKAN', assignee_id: 'u-budi' },
  ],
  content: [
    { id: 'c1', year: 2026, important_day_id: 'd1', status: 'DITUGASKAN', assignee_id: 'u-budi', design_deadline: '2026-04-04', post_date: '2026-04-06' },
    { id: 'c2', year: 2026, important_day_id: 'd1', status: 'PROSES_DESAIN', assignee_id: 'u-ani', design_deadline: null, post_date: '2026-04-02' },
    { id: 'c3', year: 2026, important_day_id: 'd1', status: 'TERPOSTING', assignee_id: 'u-budi', design_deadline: '2026-04-04', post_date: '2026-04-06' },
    { id: 'c4', year: 2026, important_day_id: 'd1', status: 'BELUM_DITUGASKAN', assignee_id: null, design_deadline: '2026-04-04', post_date: '2026-04-06' },
  ],
  importantDays: [{ id: 'd1', name: 'Hari Pendidikan Nasional' }],
  birthdayTasks: [
    { id: 'b1', year: 2026, status: 'DITUGASKAN', assignee_id: 'u-ani', birthday_user_id: 'u-budi' },
    { id: 'b2', year: 2026, status: 'DITUGASKAN', assignee_id: 'u-budi', birthday_user_id: 'u-ani' },
    { id: 'b3', year: 2026, status: 'SELESAI', assignee_id: 'u-budi', birthday_user_id: 'u-ani' },
  ],
}

describe('buildReminderJobs', () => {
  it('menghasilkan pengingat yang tepat pada 1 April 2026', () => {
    const jobs = buildReminderJobs(source, rules, '2026-04-01', { appUrl: 'https://medinfo.vercel.app/' })
    expect(jobs.map((j) => j.key).sort()).toEqual(
      [
        'CONTENT|c1|u-budi|2026-04-01',
        'CONTENT|c2|u-ani|2026-04-01',
        'PROJECT_DEADLINE|p1|u-budi|2026-04-01',
        'TASK_DEADLINE|t1|u-ani|2026-04-01',
        'TASK_DEADLINE|t3|u-budi|2026-04-01',
        'BIRTHDAY|b2|u-budi|2026-04-01',
      ].sort(),
    )

    const projectJob = jobs.find((j) => j.event_type === 'PROJECT_DEADLINE')!
    expect(projectJob).toMatchObject({
      target_id: 'p1',
      recipient_id: 'u-budi',
      phone: '6281234567890',
      due_date: '2026-04-04',
      days_before: 3,
      message:
        '[Medinfo] Halo Budi, pengingat H-3: deadline proker "Video Profil" adalah 4 April 2026. Detail: https://medinfo.vercel.app/proker/p1',
    })

    const taskToday = jobs.find((j) => j.target_id === 't1')!
    expect(taskToday.message).toContain('HARI INI')
    expect(taskToday.message).toContain('Storyboard')
    expect(taskToday.message).toContain('1 April 2026')

    const contentJob = jobs.find((j) => j.target_id === 'c2')!
    expect(contentJob.message).toContain('H-1')
    expect(contentJob.message).toContain('"Hari Pendidikan Nasional" (2026)')
    expect(contentJob.message).toContain('2 April 2026')
    expect(contentJob.message).toContain('https://medinfo.vercel.app/kalender')

    const birthdayJob = jobs.find((j) => j.event_type === 'BIRTHDAY')!
    expect(birthdayJob.message).toContain('H-1')
    expect(birthdayJob.message).toContain('Ani')
    expect(birthdayJob.message).toContain('2 April 2026')
    expect(birthdayJob.message).toContain('https://medinfo.vercel.app/ulang-tahun')
  })

  it('tidak mengirim hari yang tidak cocok dengan rule', () => {
    expect(buildReminderJobs(source, rules, '2026-04-05')).toEqual([])
  })

  it('menghormati rule yang dinonaktifkan', () => {
    const disabled = rules.map((r) => (r.event_type === 'PROJECT_DEADLINE' ? { ...r, enabled: false } : r))
    const jobs = buildReminderJobs(source, disabled, '2026-04-01')
    expect(jobs.some((j) => j.event_type === 'PROJECT_DEADLINE')).toBe(false)
    expect(jobs).toHaveLength(5)
  })

  it('ulang tahun 29 Februari dirayakan 28 Februari pada tahun non-kabisat', () => {
    const leapSource: ReminderSource = {
      ...source,
      profiles: [
        ...source.profiles,
        { id: 'u-leap', name: 'Rudi', birth_date: '2000-02-29', is_active: true, phone_wa: '6281299999999' },
      ],
      birthdayTasks: [
        { id: 'b-leap', year: 2026, status: 'DITUGASKAN', assignee_id: 'u-ani', birthday_user_id: 'u-leap' },
      ],
    }
    const jobs = buildReminderJobs(leapSource, rules, '2026-02-27')
    expect(jobs).toHaveLength(1)
    expect(jobs[0]).toMatchObject({ event_type: 'BIRTHDAY', due_date: '2026-02-28', days_before: 1, recipient_id: 'u-ani' })
    expect(jobs[0]!.message).toContain('Rudi')
    expect(jobs[0]!.message).toContain('28 Februari 2026')
  })

  it('tidak membuat job duplikat', () => {
    const dupRules = [...rules, { event_type: 'PROJECT_DEADLINE' as const, days_before: 3, enabled: true }]
    const jobs = buildReminderJobs(source, dupRules, '2026-04-01')
    expect(jobs.filter((j) => j.target_id === 'p1')).toHaveLength(1)
  })
})
