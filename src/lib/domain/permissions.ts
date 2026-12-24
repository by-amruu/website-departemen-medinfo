import type { Role } from '../types'

/** Bentuk minimum aktor untuk pengecekan izin (cocok dengan row tabel profiles). */
export interface Actor {
  id: string
  role: Role
  is_active: boolean
}

/** Presma, Wapresma, dan Kadep setara dalam hak kelola. */
export function isAdmin(actor: Pick<Actor, 'role' | 'is_active'> | null | undefined): boolean {
  if (!actor || !actor.is_active) return false
  return actor.role === 'PRESMA' || actor.role === 'WAPRESMA' || actor.role === 'KADEP'
}

export function canManageMembers(actor: Actor | null | undefined): boolean {
  return isAdmin(actor)
}

export function canManageProjects(actor: Actor | null | undefined): boolean {
  return isAdmin(actor)
}

export function canManageImportantDays(actor: Actor | null | undefined): boolean {
  return isAdmin(actor)
}

export function canManageDriveLinks(actor: Actor | null | undefined): boolean {
  return isAdmin(actor)
}

/** Anggota boleh menambah link dokumentasi; edit/hapus hanya milik sendiri atau admin. */
export function canCreateDriveLink(actor: Actor | null | undefined): boolean {
  return !!actor && actor.is_active
}

export function canEditDriveLink(
  actor: Actor | null | undefined,
  link: { created_by: string | null },
): boolean {
  if (!actor || !actor.is_active) return false
  return isAdmin(actor) || link.created_by === actor.id
}

/** Tugas dapat diubah admin, atau assignee untuk kolom terbatas (status/catatan/link). */
export function canUpdateTask(
  actor: Actor | null | undefined,
  task: { assignee_id: string | null },
): boolean {
  if (!actor || !actor.is_active) return false
  return isAdmin(actor) || task.assignee_id === actor.id
}

/** Kolom yang boleh diubah assignee non-admin pada sebuah tugas. */
export const ASSIGNEE_EDITABLE_TASK_FIELDS = ['status', 'notes'] as const
export const ASSIGNEE_EDITABLE_CONTENT_FIELDS = ['status', 'asset_link', 'ig_link', 'notes'] as const
export const ASSIGNEE_EDITABLE_BIRTHDAY_FIELDS = ['status', 'asset_link', 'notes'] as const
