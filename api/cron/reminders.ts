import type { VercelRequest, VercelResponse } from '@vercel/node'
import { timingSafeEqual } from 'node:crypto'
import { HttpError, getAdminClient, sendError } from '../_lib/supabaseAdmin'
import { sendWhatsApp } from '../_lib/fonnte'
import { buildReminderJobs, type ReminderRule, type ReminderSource } from '../../src/lib/domain/reminders'
import {
  runReminderJobs,
  type ReminderLogEntry,
  type ReminderLogStatus,
  type ReminderStore,
} from '../../src/lib/domain/reminderRunner'
import { reminderKey } from '../../src/lib/domain/reminders'
import { wibToday } from '../../src/lib/domain/dates'

function verifyCronSecret(req: VercelRequest): void {
  const secret = process.env.CRON_SECRET
  if (!secret) throw new HttpError(500, 'CRON_SECRET belum diatur')
  const header = req.headers.authorization ?? ''
  const value = Array.isArray(header) ? header[0] ?? '' : header
  const provided = /^Bearer\s+(.+)$/i.exec(value)?.[1] ?? ''
  const a = Buffer.from(provided)
  const b = Buffer.from(secret)
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    throw new HttpError(401, 'Cron secret tidak valid')
  }
}

function resolveAppUrl(req: VercelRequest): string {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/+$/, '')
  const protoHeader = req.headers['x-forwarded-proto']
  const proto = (Array.isArray(protoHeader) ? protoHeader[0] : protoHeader) ?? 'https'
  const host = req.headers.host
  return host ? `${proto}://${host}` : ''
}

function assertNoError(error: { message: string } | null, context: string): void {
  if (error) throw new HttpError(500, `Gagal memuat ${context}: ${error.message}`)
}

/**
 * GET/POST /api/cron/reminders
 * Dipanggil Vercel Cron harian (08:00 WIB). Header: Authorization: Bearer <CRON_SECRET>.
 * Menghitung pengingat WhatsApp (Fonnte) untuk deadline proker, tugas, konten, dan ulang tahun.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST')
    res.status(405).json({ error: 'Metode tidak diizinkan' })
    return
  }

  try {
    verifyCronSecret(req)
    const admin = getAdminClient()
    const token = process.env.FONNTE_TOKEN
    if (!token) throw new HttpError(500, 'FONNTE_TOKEN belum diatur')

    const today = wibToday()
    const appUrl = resolveAppUrl(req)
    const dryRun = req.query.dryRun === '1' || req.query.dryRun === 'true'

    const [settingsRes, projectsRes, tasksRes, contentRes, daysRes, birthdayRes, profilesRes] =
      await Promise.all([
        admin.from('medinfo_reminder_settings').select('event_type, days_before, enabled, send_time').eq('enabled', true),
        admin.from('medinfo_projects').select('id, title, end_date, status, owner_id').not('end_date', 'is', null),
        admin.from('medinfo_project_tasks').select('id, project_id, title, due_date, status, assignee_id').not('due_date', 'is', null),
        admin
          .from('medinfo_content_assignments')
          .select('id, year, important_day_id, status, assignee_id, design_deadline, post_date'),
        admin.from('medinfo_important_days').select('id, name'),
        admin.from('medinfo_birthday_tasks').select('id, year, status, assignee_id, birthday_user_id'),
        admin.from('medinfo_profiles').select('id, name, birth_date, is_active, phone_wa'),
      ])

    assertNoError(settingsRes.error, 'pengaturan reminder')
    assertNoError(projectsRes.error, 'proker')
    assertNoError(tasksRes.error, 'tugas')
    assertNoError(contentRes.error, 'penugasan konten')
    assertNoError(daysRes.error, 'hari besar')
    assertNoError(birthdayRes.error, 'tugas ulang tahun')
    assertNoError(profilesRes.error, 'profil')

    const source: ReminderSource = {
      projects: projectsRes.data as ReminderSource['projects'],
      tasks: tasksRes.data as ReminderSource['tasks'],
      content: contentRes.data as ReminderSource['content'],
      importantDays: daysRes.data as ReminderSource['importantDays'],
      birthdayTasks: birthdayRes.data as ReminderSource['birthdayTasks'],
      profiles: profilesRes.data as ReminderSource['profiles'],
    }
    const rules = settingsRes.data as ReminderRule[]
    const jobs = buildReminderJobs(source, rules, today, { appUrl })

    if (dryRun) {
      res.status(200).json({
        dry_run: true,
        scheduled_for: today,
        total_jobs: jobs.length,
        jobs: jobs.map((j) => ({
          key: j.key,
          event_type: j.event_type,
          target_id: j.target_id,
          recipient_id: j.recipient_id,
          phone: j.phone,
          message: j.message,
        })),
      })
      return
    }

    const store: ReminderStore = {
      async getExisting(batch) {
        const map = new Map<string, ReminderLogStatus>()
        const { data, error } = await admin
          .from('medinfo_reminder_logs')
          .select('event_type, target_id, recipient_id, status')
          .eq('scheduled_for', today)
        if (error) throw new HttpError(500, `Gagal membaca log reminder: ${error.message}`)
        for (const row of (data ?? []) as {
          event_type: ReminderRule['event_type']
          target_id: string
          recipient_id: string
          status: ReminderLogStatus
        }[]) {
          map.set(reminderKey(row.event_type, row.target_id, row.recipient_id, today), row.status)
        }
        // Hanya pedulikan key yang relevan untuk batch ini.
        const wanted = new Set(batch.map((j) => j.key))
        for (const key of map.keys()) if (!wanted.has(key)) map.delete(key)
        return map
      },
      async save(entry: ReminderLogEntry) {
        const { error } = await admin
          .from('medinfo_reminder_logs')
          .upsert(entry, { onConflict: 'event_type,target_id,recipient_id,scheduled_for' })
        if (error) throw new HttpError(500, `Gagal menyimpan log reminder: ${error.message}`)
      },
    }

    const summary = await runReminderJobs(jobs, store, (job) =>
      sendWhatsApp(token, job.phone, job.message),
    )

    res.status(200).json({ scheduled_for: today, ...summary })
  } catch (err) {
    sendError(res, err)
  }
}
