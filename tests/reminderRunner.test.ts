import { describe, it, expect } from 'vitest'
import { runReminderJobs, type ReminderLogEntry, type ReminderLogStatus, type ReminderStore } from '@/lib/domain/reminderRunner'
import type { ReminderJob } from '@/lib/domain/reminders'

function job(key: string): ReminderJob {
  const [event_type, target_id, recipient_id, scheduled_for] = key.split('|') as [
    ReminderJob['event_type'],
    string,
    string,
    string,
  ]
  return {
    key,
    event_type,
    target_id,
    recipient_id,
    scheduled_for,
    due_date: '2026-04-04',
    days_before: 3,
    phone: '6281234567890',
    message: `Pesan ${key}`,
  }
}

class MemoryStore implements ReminderStore {
  logs = new Map<string, ReminderLogEntry>()
  keyOf(e: Pick<ReminderLogEntry, 'event_type' | 'target_id' | 'recipient_id' | 'scheduled_for'>) {
    return `${e.event_type}|${e.target_id}|${e.recipient_id}|${e.scheduled_for}`
  }
  async getExisting(jobs: ReminderJob[]) {
    const map = new Map<string, ReminderLogStatus>()
    for (const j of jobs) {
      const log = this.logs.get(j.key)
      if (log) map.set(j.key, log.status)
    }
    return map
  }
  async save(entry: ReminderLogEntry) {
    this.logs.set(this.keyOf(entry), entry)
  }
}

describe('runReminderJobs', () => {
  const jobs = [job('PROJECT_DEADLINE|p1|u1|2026-04-01'), job('TASK_DEADLINE|t1|u2|2026-04-01')]

  it('mengirim, mencatat log, lalu melewati yang sudah terkirim', async () => {
    const store = new MemoryStore()
    const sentKeys: string[] = []
    const sender = async (j: ReminderJob) => {
      sentKeys.push(j.key)
      return { ok: true, response: '{"status":true}' }
    }

    const first = await runReminderJobs(jobs, store, sender, () => new Date('2026-04-01T01:00:00Z'))
    expect(first).toEqual({ total: 2, sent: 2, failed: 0, skipped: 0 })
    expect(store.logs.size).toBe(2)
    expect(store.logs.get(jobs[0]!.key)!.status).toBe('TERKIRIM')
    expect(store.logs.get(jobs[0]!.key)!.sent_at).toBe('2026-04-01T01:00:00.000Z')

    const second = await runReminderJobs(jobs, store, sender)
    expect(second).toEqual({ total: 2, sent: 0, failed: 0, skipped: 2 })
    expect(sentKeys).toHaveLength(2)
  })

  it('job gagal dicatat GAGAL dan dicoba ulang pada eksekusi berikutnya', async () => {
    const store = new MemoryStore()
    let failFirst = true
    const sender = async () => {
      if (failFirst) {
        failFirst = false
        return { ok: false, response: 'token tidak valid' }
      }
      return { ok: true, response: 'ok' }
    }

    const first = await runReminderJobs(jobs, store, sender)
    expect(first).toEqual({ total: 2, sent: 1, failed: 1, skipped: 0 })
    expect(store.logs.get(jobs[0]!.key)!.status).toBe('GAGAL')
    expect(store.logs.get(jobs[0]!.key)!.sent_at).toBeNull()

    const second = await runReminderJobs(jobs, store, sender)
    expect(second).toEqual({ total: 2, sent: 1, failed: 0, skipped: 1 })
    expect(store.logs.get(jobs[0]!.key)!.status).toBe('TERKIRIM')
    expect(store.logs.size).toBe(2)
  })

  it('exception dari sender dianggap gagal, bukan crash', async () => {
    const store = new MemoryStore()
    const summary = await runReminderJobs(jobs, store, async () => {
      throw new Error('jaringan putus')
    })
    expect(summary).toEqual({ total: 2, sent: 0, failed: 2, skipped: 0 })
    expect(store.logs.get(jobs[0]!.key)!.provider_response).toBe('jaringan putus')
  })

  it('tanpa job tidak menyentuh store', async () => {
    const store = new MemoryStore()
    expect(await runReminderJobs([], store, async () => ({ ok: true, response: '' }))).toEqual({
      total: 0,
      sent: 0,
      failed: 0,
      skipped: 0,
    })
  })
})
