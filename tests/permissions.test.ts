import { describe, it, expect } from 'vitest'
import {
  canCreateDriveLink,
  canEditDriveLink,
  canUpdateTask,
  isAdmin,
  type Actor,
} from '@/lib/domain/permissions'

const presma: Actor = { id: 'u1', role: 'PRESMA', is_active: true }
const wapresma: Actor = { id: 'u6', role: 'WAPRESMA', is_active: true }
const wapresmaNonaktif: Actor = { id: 'u7', role: 'WAPRESMA', is_active: false }
const kadep: Actor = { id: 'u2', role: 'KADEP', is_active: true }
const anggota: Actor = { id: 'u3', role: 'ANGGOTA', is_active: true }
const anggotaNonaktif: Actor = { id: 'u4', role: 'ANGGOTA', is_active: false }
const kadepNonaktif: Actor = { id: 'u5', role: 'KADEP', is_active: false }

describe('permissions', () => {
  it('presma, wapresma, dan kadep setara sebagai admin', () => {
    expect(isAdmin(presma)).toBe(true)
    expect(isAdmin(wapresma)).toBe(true)
    expect(isAdmin(kadep)).toBe(true)
    expect(isAdmin(anggota)).toBe(false)
  })

  it('akun nonaktif tidak punya akses walau role admin', () => {
    expect(isAdmin(kadepNonaktif)).toBe(false)
    expect(isAdmin(wapresmaNonaktif)).toBe(false)
    expect(canCreateDriveLink(anggotaNonaktif)).toBe(false)
    expect(canUpdateTask(kadepNonaktif, { assignee_id: 'u5' })).toBe(false)
  })

  it('tugas hanya bisa diubah admin atau assignee-nya', () => {
    expect(canUpdateTask(kadep, { assignee_id: 'u3' })).toBe(true)
    expect(canUpdateTask(anggota, { assignee_id: 'u3' })).toBe(true)
    expect(canUpdateTask(anggota, { assignee_id: 'u2' })).toBe(false)
    expect(canUpdateTask(anggota, { assignee_id: null })).toBe(false)
  })

  it('drive link: anggota bisa tambah, edit hanya milik sendiri', () => {
    expect(canCreateDriveLink(anggota)).toBe(true)
    expect(canEditDriveLink(anggota, { created_by: 'u3' })).toBe(true)
    expect(canEditDriveLink(anggota, { created_by: 'u2' })).toBe(false)
    expect(canEditDriveLink(kadep, { created_by: 'u3' })).toBe(true)
    expect(canEditDriveLink(null, { created_by: 'u3' })).toBe(false)
  })
})
