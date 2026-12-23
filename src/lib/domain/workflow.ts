import type {
  BirthdayTaskStatus,
  ContentStatus,
  ProjectStatus,
  TaskStatus,
} from '../types'

/** Transisi status proker yang diizinkan. */
export const PROJECT_TRANSITIONS: Record<ProjectStatus, ProjectStatus[]> = {
  PERENCANAAN: ['BERJALAN', 'DITUNDA', 'DIBATALKAN'],
  BERJALAN: ['REVIEW', 'DITUNDA', 'DIBATALKAN'],
  REVIEW: ['BERJALAN', 'SELESAI', 'DITUNDA'],
  DITUNDA: ['PERENCANAAN', 'BERJALAN', 'DIBATALKAN'],
  SELESAI: ['BERJALAN'],
  DIBATALKAN: ['PERENCANAAN'],
}

export function canTransitionProject(from: ProjectStatus, to: ProjectStatus): boolean {
  if (from === to) return true
  return PROJECT_TRANSITIONS[from].includes(to)
}

/**
 * Aturan integritas saat status proker berubah:
 * - menjadi SELESAI => progress dipaksa 100
 * - progress 100 pada proker aktif => status otomatis SELESAI
 */
export function normalizeProjectStatus(
  status: ProjectStatus,
  progress: number,
): { status: ProjectStatus; progress: number } {
  const clamped = Math.min(100, Math.max(0, Math.round(progress)))
  if (status === 'SELESAI') return { status, progress: 100 }
  if (clamped === 100 && (status === 'BERJALAN' || status === 'REVIEW')) {
    return { status: 'SELESAI', progress: 100 }
  }
  return { status, progress: clamped }
}

export const TASK_TRANSITIONS: Record<TaskStatus, TaskStatus[]> = {
  TODO: ['DIKERJAKAN', 'SELESAI'],
  DIKERJAKAN: ['TODO', 'SELESAI'],
  SELESAI: ['TODO', 'DIKERJAKAN'],
}

export function canTransitionTask(from: TaskStatus, to: TaskStatus): boolean {
  return from === to || TASK_TRANSITIONS[from].includes(to)
}

/** Status konten yang wajar dilanjutkan dari status saat ini. */
export const CONTENT_TRANSITIONS: Record<ContentStatus, ContentStatus[]> = {
  BELUM_DITUGASKAN: ['DITUGASKAN'],
  DITUGASKAN: ['PROSES_DESAIN', 'BELUM_DITUGASKAN'],
  PROSES_DESAIN: ['REVIEW', 'DITUGASKAN'],
  REVIEW: ['SIAP_POSTING', 'PROSES_DESAIN'],
  SIAP_POSTING: ['TERPOSTING', 'REVIEW'],
  TERPOSTING: ['SIAP_POSTING'],
}

export function canTransitionContent(from: ContentStatus, to: ContentStatus): boolean {
  return from === to || CONTENT_TRANSITIONS[from].includes(to)
}

export const BIRTHDAY_TRANSITIONS: Record<BirthdayTaskStatus, BirthdayTaskStatus[]> = {
  DITUGASKAN: ['PROSES', 'SELESAI'],
  PROSES: ['SELESAI', 'DITUGASKAN'],
  SELESAI: ['PROSES'],
}

export function canTransitionBirthday(from: BirthdayTaskStatus, to: BirthdayTaskStatus): boolean {
  return from === to || BIRTHDAY_TRANSITIONS[from].includes(to)
}

/** Ringkasan progres dari checklist tugas: persentase tugas SELESAI. */
export function progressFromTasks(tasks: { status: TaskStatus }[]): number {
  if (tasks.length === 0) return 0
  const done = tasks.filter((t) => t.status === 'SELESAI').length
  return Math.round((done / tasks.length) * 100)
}

/** Tugas dianggap terlambat bila belum selesai dan due_date sudah lewat dari hari ini (WIB). */
export function isTaskOverdue(dueDate: string | null, today: string, status: TaskStatus): boolean {
  if (!dueDate || status === 'SELESAI') return false
  return dueDate < today
}
