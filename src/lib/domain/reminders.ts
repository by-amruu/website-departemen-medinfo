import type { ContentStatus, ProjectStatus, ReminderEventType, TaskStatus, BirthdayTaskStatus } from '../types'
import { birthdayInYear, diffDays, formatDateId } from './dates'
import { normalizePhoneWa } from './phone'

export interface ReminderRule {
  event_type: ReminderEventType
  days_before: number
  enabled: boolean
  send_time?: string
}

export interface ReminderSource {
  projects: {
    id: string
    title: string
    end_date: string | null
    status: ProjectStatus
    owner_id: string | null
  }[]
  tasks: {
    id: string
    project_id: string
    title: string
    due_date: string | null
    status: TaskStatus
    assignee_id: string | null
  }[]
  content: {
    id: string
    year: number
    important_day_id: string
    status: ContentStatus
    assignee_id: string | null
    design_deadline: string | null
    post_date: string | null
  }[]
  importantDays: { id: string; name: string }[]
  birthdayTasks: {
    id: string
    year: number
    status: BirthdayTaskStatus
    assignee_id: string | null
    birthday_user_id: string
  }[]
  profiles: {
    id: string
    name: string
    birth_date: string | null
    is_active: boolean
    phone_wa: string | null
  }[]
}

export interface ReminderJob {
  /** Kunci unik idempotensi: `${event_type}|${target_id}|${recipient_id}|${scheduled_for}` */
  key: string
  event_type: ReminderEventType
  target_id: string
  recipient_id: string
  /** Tanggal pengiriman (hari ini di WIB). */
  scheduled_for: string
  /** Tanggal jatuh tempo (deadline/ulang tahun). */
  due_date: string
  days_before: number
  phone: string
  message: string
}

export interface BuildReminderOptions {
  /** Basis URL aplikasi untuk tautan di pesan, mis. https://medinfo.vercel.app */
  appUrl?: string
}

export function reminderKey(
  eventType: ReminderEventType,
  targetId: string,
  recipientId: string,
  scheduledFor: string,
): string {
  return `${eventType}|${targetId}|${recipientId}|${scheduledFor}`
}

export function countdownLabel(daysBefore: number): string {
  return daysBefore === 0 ? 'HARI INI' : `H-${daysBefore}`
}

/**
 * Menghitung semua pengingat yang harus dikirim pada `today` (WIB).
 * Aturan: reminder dikirim saat selisih hari (due_date - today) sama dengan days_before
 * pada rule yang aktif. Penerima harus aktif dan punya nomor WA valid.
 */
export function buildReminderJobs(
  source: ReminderSource,
  rules: ReminderRule[],
  today: string,
  options: BuildReminderOptions = {},
): ReminderJob[] {
  const appUrl = (options.appUrl ?? '').replace(/\/+$/, '')
  const activeRules = rules.filter((r) => r.enabled)
  const profileById = new Map(source.profiles.map((p) => [p.id, p]))
  const dayById = new Map(source.importantDays.map((d) => [d.id, d]))
  const jobs = new Map<string, ReminderJob>()

  interface Recipient {
    id: string
    name: string
    phone: string
  }

  const resolveRecipient = (id: string | null): Recipient | null => {
    if (!id) return null
    const profile = profileById.get(id)
    if (!profile || !profile.is_active) return null
    const phone = normalizePhoneWa(profile.phone_wa)
    if (!phone) return null
    return { id: profile.id, name: profile.name, phone }
  }

  const pushJob = (
    eventType: ReminderEventType,
    targetId: string,
    dueDate: string,
    daysBefore: number,
    recipient: Recipient,
    buildMessage: (recipientName: string) => string,
  ) => {
    const key = reminderKey(eventType, targetId, recipient.id, today)
    if (jobs.has(key)) return
    jobs.set(key, {
      key,
      event_type: eventType,
      target_id: targetId,
      recipient_id: recipient.id,
      scheduled_for: today,
      due_date: dueDate,
      days_before: daysBefore,
      phone: recipient.phone,
      message: buildMessage(recipient.name),
    })
  }

  const matchRule = (eventType: ReminderEventType, dueDate: string): number | null => {
    for (const rule of activeRules) {
      if (rule.event_type !== eventType) continue
      if (diffDays(today, dueDate) === rule.days_before) return rule.days_before
    }
    return null
  }

  // 1. Deadline proker
  for (const project of source.projects) {
    if (!project.end_date) continue
    if (project.status === 'SELESAI' || project.status === 'DIBATALKAN') continue
    const daysBefore = matchRule('PROJECT_DEADLINE', project.end_date)
    if (daysBefore === null) continue
    const recipient = resolveRecipient(project.owner_id)
    if (!recipient) continue
    pushJob('PROJECT_DEADLINE', project.id, project.end_date, daysBefore, recipient, (name) => {
      const link = appUrl ? ` Detail: ${appUrl}/proker/${project.id}` : ''
      return `[Medinfo] Halo ${name}, pengingat ${countdownLabel(daysBefore)}: deadline proker "${project.title}" adalah ${formatDateId(project.end_date!)}.${link}`
    })
  }

  // 2. Deadline tugas
  for (const task of source.tasks) {
    if (!task.due_date || task.status === 'SELESAI') continue
    const daysBefore = matchRule('TASK_DEADLINE', task.due_date)
    if (daysBefore === null) continue
    const recipient = resolveRecipient(task.assignee_id)
    if (!recipient) continue
    pushJob('TASK_DEADLINE', task.id, task.due_date, daysBefore, recipient, (name) => {
      const link = appUrl ? ` Detail: ${appUrl}/proker/${task.project_id}` : ''
      return `[Medinfo] Halo ${name}, pengingat ${countdownLabel(daysBefore)}: tugas "${task.title}" jatuh tempo ${formatDateId(task.due_date!)}.${link}`
    })
  }

  // 3. Konten hari besar
  for (const content of source.content) {
    if (content.status === 'TERPOSTING') continue
    const dueDate = content.design_deadline ?? content.post_date
    if (!dueDate) continue
    const daysBefore = matchRule('CONTENT', dueDate)
    if (daysBefore === null) continue
    const recipient = resolveRecipient(content.assignee_id)
    if (!recipient) continue
    const dayName = dayById.get(content.important_day_id)?.name ?? 'Hari besar'
    pushJob('CONTENT', content.id, dueDate, daysBefore, recipient, (name) => {
      const link = appUrl ? ` Detail: ${appUrl}/kalender` : ''
      return `[Medinfo] Halo ${name}, pengingat ${countdownLabel(daysBefore)}: desain konten "${dayName}" (${content.year}) deadline ${formatDateId(dueDate)}.${link}`
    })
  }

  // 4. Ulang tahun anggota
  for (const task of source.birthdayTasks) {
    if (task.status === 'SELESAI') continue
    const birthdayPerson = profileById.get(task.birthday_user_id)
    if (!birthdayPerson || !birthdayPerson.is_active || !birthdayPerson.birth_date) continue
    const dueDate = birthdayInYear(birthdayPerson.birth_date, task.year)
    const daysBefore = matchRule('BIRTHDAY', dueDate)
    if (daysBefore === null) continue
    const recipient = resolveRecipient(task.assignee_id)
    if (!recipient) continue
    pushJob('BIRTHDAY', task.id, dueDate, daysBefore, recipient, (name) => {
      const link = appUrl ? ` Detail: ${appUrl}/ulang-tahun` : ''
      return `[Medinfo] Halo ${name}, pengingat ${countdownLabel(daysBefore)}: tugas ucapan ulang tahun untuk ${birthdayPerson.name} (${formatDateId(dueDate)}).${link}`
    })
  }

  return [...jobs.values()]
}
