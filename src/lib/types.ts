export type Role = 'PRESMA' | 'WAPRESMA' | 'KADEP' | 'ANGGOTA'

export interface Profile {
  id: string
  name: string
  email: string
  phone_wa: string | null
  birth_date: string | null
  role: Role
  is_active: boolean
  created_at: string
}

export type ProjectType = 'BEM' | 'MEDINFO'
export type ProjectStatus = 'PERENCANAAN' | 'BERJALAN' | 'REVIEW' | 'SELESAI' | 'DITUNDA' | 'DIBATALKAN'
export type Priority = 'RENDAH' | 'SEDANG' | 'TINGGI'
export type TaskStatus = 'TODO' | 'DIKERJAKAN' | 'SELESAI'
export type DayCategory = 'NASIONAL' | 'INTERNASIONAL'
export type ContentStatus =
  | 'BELUM_DITUGASKAN'
  | 'DITUGASKAN'
  | 'PROSES_DESAIN'
  | 'REVIEW'
  | 'SIAP_POSTING'
  | 'TERPOSTING'
export type BirthdayTaskStatus = 'DITUGASKAN' | 'PROSES' | 'SELESAI'
export type ReminderEventType = 'PROJECT_DEADLINE' | 'TASK_DEADLINE' | 'CONTENT' | 'BIRTHDAY'

export interface Project {
  id: string
  title: string
  description: string | null
  type: ProjectType
  status: ProjectStatus
  priority: Priority
  start_date: string | null
  end_date: string | null
  owner_id: string | null
  progress: number
  created_by: string | null
  created_at: string
  updated_at: string
}

export interface ProjectTask {
  id: string
  project_id: string
  title: string
  assignee_id: string | null
  due_date: string | null
  status: TaskStatus
  notes: string | null
  created_at: string
  updated_at: string
}

export interface ProjectUpdate {
  id: string
  project_id: string
  user_id: string
  content: string
  progress_snapshot: number | null
  created_at: string
}

export interface ImportantDay {
  id: string
  name: string
  month: number
  day: number
  category: DayCategory
  is_recurring: boolean
  description: string | null
  created_at: string
}

export interface ContentAssignment {
  id: string
  important_day_id: string
  year: number
  assignee_id: string | null
  design_deadline: string | null
  post_date: string | null
  status: ContentStatus
  asset_link: string | null
  ig_link: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

export interface BirthdayTask {
  id: string
  birthday_user_id: string
  year: number
  assignee_id: string | null
  status: BirthdayTaskStatus
  asset_link: string | null
  notes: string | null
  created_at: string
  updated_at: string
}

export interface DriveLink {
  id: string
  title: string
  url: string
  category: string
  project_id: string | null
  description: string | null
  created_by: string | null
  created_at: string
}

export interface ReminderSetting {
  id: string
  event_type: ReminderEventType
  days_before: number
  enabled: boolean
  send_time: string
}

export interface ReminderLog {
  id: string
  event_type: ReminderEventType
  target_id: string
  recipient_id: string
  scheduled_for: string
  sent_at: string | null
  status: 'TERKIRIM' | 'GAGAL'
  provider_response: string | null
  created_at: string
}
