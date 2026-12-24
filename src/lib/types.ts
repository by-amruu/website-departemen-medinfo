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

/** Jabatan anggota BEM untuk katalog ulang tahun & desain ucapan. */
export type BemPosition =
  | 'PRESMA'
  | 'WAPRESMA'
  | 'KADEP'
  | 'BENDAHARA_KABINET'
  | 'SEKRETARIS_KABINET'
  | 'MENTERI_DALAM_NEGERI'
  | 'MENTERI_LUAR_NEGERI'
  | 'MENTERI_UKM'

/**
 * Data anggota BEM untuk kebutuhan ulang tahun & desain ucapan.
 * Sengaja tanpa akun login, email, nomor WA, maupun tahun lahir.
 */
export interface BemMember {
  id: string
  full_name: string
  /** Bulan lahir 1-12. */
  birth_month: number
  /** Tanggal lahir 1-31 (29 Feb didukung). */
  birth_day: number
  /** null = data lama yang jabatannya belum diperbarui. */
  position: BemPosition | null
  /** Tahun terakhir desain ucapan ditandai selesai; null = belum ditandai. */
  design_done_year: number | null
  created_at: string
  updated_at: string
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

export interface Project {
  id: string
  title: string
  description: string | null
  type: ProjectType
  status: ProjectStatus
  priority: Priority
  start_date: string | null
  end_date: string | null
  /** Nama penanggung jawab (diketik manual, tanpa akun login). */
  owner_name: string | null
  progress: number
  created_by: string | null
  created_at: string
  updated_at: string
}

export interface ProjectTask {
  id: string
  project_id: string
  title: string
  /** Nama penanggung jawab tugas (diketik manual, tanpa akun login). */
  assignee_name: string | null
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
