import type { ReminderEventType } from '../types'
import type { ReminderJob } from './reminders'

export type ReminderLogStatus = 'TERKIRIM' | 'GAGAL'

export interface ReminderLogEntry {
  event_type: ReminderEventType
  target_id: string
  recipient_id: string
  scheduled_for: string
  sent_at: string | null
  status: ReminderLogStatus
  provider_response: string | null
}

export interface ReminderStore {
  /** Mengembalikan status log yang sudah ada untuk job (berdasarkan kunci unik). */
  getExisting(jobs: ReminderJob[]): Promise<Map<string, ReminderLogStatus>>
  /** Upsert log berdasarkan kunci unik (event_type, target_id, recipient_id, scheduled_for). */
  save(entry: ReminderLogEntry): Promise<void>
}

export interface ReminderSendResult {
  ok: boolean
  response: string
}

export type ReminderSender = (job: ReminderJob) => Promise<ReminderSendResult>

export interface RunSummary {
  total: number
  sent: number
  failed: number
  skipped: number
}

/**
 * Menjalankan pengiriman reminder secara idempotent:
 * - job yang sudah berstatus TERKIRIM pada hari yang sama dilewati;
 * - job yang sebelumnya GAGAL dicoba ulang dan log-nya diperbarui.
 */
export async function runReminderJobs(
  jobs: ReminderJob[],
  store: ReminderStore,
  sender: ReminderSender,
  now: () => Date = () => new Date(),
): Promise<RunSummary> {
  const summary: RunSummary = { total: jobs.length, sent: 0, failed: 0, skipped: 0 }
  if (jobs.length === 0) return summary

  const existing = await store.getExisting(jobs)

  for (const job of jobs) {
    const previous = existing.get(job.key)
    if (previous === 'TERKIRIM') {
      summary.skipped++
      continue
    }

    let result: ReminderSendResult
    try {
      result = await sender(job)
    } catch (err) {
      result = { ok: false, response: err instanceof Error ? err.message : String(err) }
    }

    const status: ReminderLogStatus = result.ok ? 'TERKIRIM' : 'GAGAL'
    await store.save({
      event_type: job.event_type,
      target_id: job.target_id,
      recipient_id: job.recipient_id,
      scheduled_for: job.scheduled_for,
      sent_at: result.ok ? now().toISOString() : null,
      status,
      provider_response: result.response.slice(0, 1000),
    })
    if (result.ok) summary.sent++
    else summary.failed++
  }

  return summary
}
