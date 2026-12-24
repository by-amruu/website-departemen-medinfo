import { diffDays, formatDayMonthId, nextBirthday } from './dates'
import type { BemPosition, ProjectStatus, TaskStatus } from '../types'

/** Aturan notifikasi Dashboard (dibekukan di kode, tanpa WA/cron). */
export const PROJECT_DEADLINE_DAYS: readonly number[] = [3, 1, 0]
export const TASK_DEADLINE_DAYS: readonly number[] = [3, 1, 0]
export const BIRTHDAY_DAYS: readonly number[] = [1, 0]

export type DashboardNotificationType = 'PROJECT_DEADLINE' | 'TASK_DEADLINE' | 'BIRTHDAY'

export interface NotificationProjectRef {
  id: string
  title: string
  end_date: string | null
  status: ProjectStatus
}

export interface NotificationTaskRef {
  id: string
  project_id: string
  title: string
  due_date: string | null
  status: TaskStatus
}

export interface NotificationBirthdayRef {
  id: string
  full_name: string
  birth_month: number
  birth_day: number
  position: BemPosition | null
  design_done_year: number | null
}

export interface NotificationSource {
  today: string
  /** Admin juga melihat notifikasi ulang tahun anggota BEM. */
  isAdmin: boolean
  projects: NotificationProjectRef[]
  tasks: NotificationTaskRef[]
  members: NotificationBirthdayRef[]
}

export interface DashboardNotification {
  key: string
  type: DashboardNotificationType
  title: string
  /** Tanggal jatuh tempo / ulang tahun (YYYY-MM-DD). */
  due_date: string
  /** 0 = hari ini, 1 = H-1, 3 = H-3. */
  days_before: number
  href: string
}

const CLOSED_PROJECT_STATUSES: ProjectStatus[] = ['SELESAI', 'DIBATALKAN']

/**
 * Notifikasi yang "jatuh" tepat hari ini (WIB):
 * - deadline proker & deadline tugas pada H-3 / H-1 / H-0 (belum selesai/dibatalkan)
 * - ulang tahun anggota BEM pada H-1 / H-0 (khusus admin, dilewati bila desain tahun ini sudah selesai)
 *
 * Penanggung jawab kini berupa nama bebas (tanpa akun), jadi semua pengguna aktif
 * melihat deadline proker/tugas; notifikasi ulang tahun tetap khusus admin.
 */
export function buildDashboardNotifications(source: NotificationSource): DashboardNotification[] {
  const { today, isAdmin, projects, tasks, members } = source
  const items: DashboardNotification[] = []

  for (const project of projects) {
    if (!project.end_date) continue
    if (CLOSED_PROJECT_STATUSES.includes(project.status)) continue
    const days = diffDays(today, project.end_date)
    if (!PROJECT_DEADLINE_DAYS.includes(days)) continue
    items.push({
      key: `PROJECT_DEADLINE|${project.id}|${project.end_date}|${days}`,
      type: 'PROJECT_DEADLINE',
      title: `Tenggat proker "${project.title}" sudah dekat`,
      due_date: project.end_date,
      days_before: days,
      href: `/proker/${project.id}`,
    })
  }

  for (const task of tasks) {
    if (!task.due_date || task.status === 'SELESAI') continue
    const days = diffDays(today, task.due_date)
    if (!TASK_DEADLINE_DAYS.includes(days)) continue
    items.push({
      key: `TASK_DEADLINE|${task.id}|${task.due_date}|${days}`,
      type: 'TASK_DEADLINE',
      title: `Tugas "${task.title}"`,
      due_date: task.due_date,
      days_before: days,
      href: `/proker/${task.project_id}`,
    })
  }

  if (isAdmin) {
    const currentYear = Number(today.slice(0, 4))
    for (const member of members) {
      if (member.design_done_year === currentYear) continue
      const { next_date, days_until } = nextBirthday(member.birth_month, member.birth_day, today)
      if (!BIRTHDAY_DAYS.includes(days_until)) continue
      items.push({
        key: `BIRTHDAY|${member.id}|${next_date}|${days_until}`,
        type: 'BIRTHDAY',
        title: `Ultah ${member.full_name} (${formatDayMonthId(member.birth_month, member.birth_day)}), aja kelalen desain ucapannya ya`,
        due_date: next_date,
        days_before: days_until,
        href: '/ulang-tahun',
      })
    }
  }

  return items.sort(
    (a, b) =>
      a.due_date.localeCompare(b.due_date) ||
      a.days_before - b.days_before ||
      a.title.localeCompare(b.title, 'id'),
  )
}
