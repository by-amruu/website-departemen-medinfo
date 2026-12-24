import type {
  BemPosition,
  ContentStatus,
  DayCategory,
  Priority,
  ProjectStatus,
  ProjectType,
  Role,
  TaskStatus,
} from './types'

export const ROLE_LABEL: Record<Role, string> = {
  PRESMA: 'Presiden Mahasiswa',
  WAPRESMA: 'Wakil Presiden Mahasiswa',
  KADEP: 'Kepala Departemen',
  ANGGOTA: 'Anggota Medinfo',
}

export const BEM_POSITION_LABEL: Record<BemPosition, string> = {
  PRESMA: 'Presiden Mahasiswa',
  WAPRESMA: 'Wakil Presiden Mahasiswa',
  KADEP: 'Kepala Departemen',
  ANGGOTA: 'Anggota BEM',
}

export const PROJECT_TYPE_LABEL: Record<ProjectType, string> = {
  BEM: 'BEM',
  MEDINFO: 'Medinfo',
}

export const PROJECT_STATUS_LABEL: Record<ProjectStatus, string> = {
  PERENCANAAN: 'Perencanaan',
  BERJALAN: 'Berjalan',
  REVIEW: 'Review',
  SELESAI: 'Selesai',
  DITUNDA: 'Ditunda',
  DIBATALKAN: 'Dibatalkan',
}

export const PRIORITY_LABEL: Record<Priority, string> = {
  RENDAH: 'Rendah',
  SEDANG: 'Sedang',
  TINGGI: 'Tinggi',
}

export const TASK_STATUS_LABEL: Record<TaskStatus, string> = {
  TODO: 'Belum',
  DIKERJAKAN: 'Dikerjakan',
  SELESAI: 'Selesai',
}

export const DAY_CATEGORY_LABEL: Record<DayCategory, string> = {
  NASIONAL: 'Nasional',
  INTERNASIONAL: 'Internasional',
}

export const CONTENT_STATUS_LABEL: Record<ContentStatus, string> = {
  BELUM_DITUGASKAN: 'Belum Ditugaskan',
  DITUGASKAN: 'Ditugaskan',
  PROSES_DESAIN: 'Proses Desain',
  REVIEW: 'Review',
  SIAP_POSTING: 'Siap Posting',
  TERPOSTING: 'Terposting',
}
