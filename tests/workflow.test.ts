import { describe, it, expect } from 'vitest'
import { canTransitionProject, normalizeProjectStatus, canTransitionTask, canTransitionContent, canTransitionBirthday, progressFromTasks, isTaskOverdue } from '@/lib/domain/workflow'

describe('workflow proker', () => {
  it('transisi status yang diizinkan', () => {
    expect(canTransitionProject('PERENCANAAN', 'BERJALAN')).toBe(true)
    expect(canTransitionProject('PERENCANAAN', 'SELESAI')).toBe(false)
    expect(canTransitionProject('BERJALAN', 'REVIEW')).toBe(true)
    expect(canTransitionProject('REVIEW', 'SELESAI')).toBe(true)
    expect(canTransitionProject('SELESAI', 'BERJALAN')).toBe(true)
    expect(canTransitionProject('BERJALAN', 'BERJALAN')).toBe(true)
  })

  it('normalisasi status & progress', () => {
    expect(normalizeProjectStatus('SELESAI', 60)).toEqual({ status: 'SELESAI', progress: 100 })
    expect(normalizeProjectStatus('BERJALAN', 100)).toEqual({ status: 'SELESAI', progress: 100 })
    expect(normalizeProjectStatus('BERJALAN', 120)).toEqual({ status: 'SELESAI', progress: 100 })
    expect(normalizeProjectStatus('BERJALAN', 55.6)).toEqual({ status: 'BERJALAN', progress: 56 })
    expect(normalizeProjectStatus('DITUNDA', 100)).toEqual({ status: 'DITUNDA', progress: 100 })
  })

  it('transisi tugas, konten, ulang tahun', () => {
    expect(canTransitionTask('TODO', 'DIKERJAKAN')).toBe(true)
    expect(canTransitionTask('SELESAI', 'TODO')).toBe(true)
    expect(canTransitionContent('DITUGASKAN', 'PROSES_DESAIN')).toBe(true)
    expect(canTransitionContent('DITUGASKAN', 'TERPOSTING')).toBe(false)
    expect(canTransitionContent('SIAP_POSTING', 'TERPOSTING')).toBe(true)
    expect(canTransitionBirthday('DITUGASKAN', 'SELESAI')).toBe(true)
    expect(canTransitionBirthday('DITUGASKAN', 'PROSES')).toBe(true)
  })

  it('progress dari checklist tugas', () => {
    expect(progressFromTasks([])).toBe(0)
    expect(progressFromTasks([{ status: 'SELESAI' }, { status: 'TODO' }, { status: 'SELESAI' }, { status: 'TODO' }])).toBe(50)
  })

  it('deteksi tugas terlambat', () => {
    expect(isTaskOverdue('2026-04-01', '2026-04-02', 'TODO')).toBe(true)
    expect(isTaskOverdue('2026-04-02', '2026-04-02', 'TODO')).toBe(false)
    expect(isTaskOverdue('2026-04-01', '2026-04-02', 'SELESAI')).toBe(false)
    expect(isTaskOverdue(null, '2026-04-02', 'TODO')).toBe(false)
  })
})
