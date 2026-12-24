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
  BENDAHARA_KABINET: 'Bendahara Kabinet',
  SEKRETARIS_KABINET: 'Sekretaris Kabinet',
  MENTERI_DALAM_NEGERI: 'Menteri Dalam Negeri',
  MENTERI_LUAR_NEGERI: 'Menteri Luar Negeri',
  MENTERI_UKM: 'Menteri UKM',
}

export function bemPositionLabel(position: BemPosition | null | undefined): string {
  return position ? BEM_POSITION_LABEL[position] : 'Jabatannya belum diisi'
}

export const PROJECT_TYPE_LABEL: Record<ProjectType, string> = {
  BEM: 'BEM',
  MEDINFO: 'Medinfo',
}

export const PROJECT_STATUS_LABEL: Record<ProjectStatus, string> = {
  PERENCANAAN: 'Sedang direncanakan',
  BERJALAN: 'Berjalan',
  REVIEW: 'Sedang direview',
  SELESAI: 'Selesai',
  DITUNDA: 'Ditunda dulu',
  DIBATALKAN: 'Dibatalkan',
}

export const PRIORITY_LABEL: Record<Priority, string> = {
  RENDAH: 'Rendah',
  SEDANG: 'Sedang',
  TINGGI: 'Tinggi',
}

export const TASK_STATUS_LABEL: Record<TaskStatus, string> = {
  TODO: 'Belum dikerjakan',
  DIKERJAKAN: 'Sedang dikerjakan',
  SELESAI: 'Selesai',
}

export const DAY_CATEGORY_LABEL: Record<DayCategory, string> = {
  NASIONAL: 'Nasional',
  INTERNASIONAL: 'Internasional',
}

export const CONTENT_STATUS_LABEL: Record<ContentStatus, string> = {
  BELUM_DITUGASKAN: 'Belum ditugaskan',
  DITUGASKAN: 'Sudah ditugaskan',
  PROSES_DESAIN: 'Sedang didesain',
  REVIEW: 'Sedang direview',
  SIAP_POSTING: 'Siap posting',
  TERPOSTING: 'Sudah terposting',
}
