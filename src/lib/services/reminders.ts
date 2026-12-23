import { supabase } from '@/lib/supabase'
import type { ReminderLog, ReminderSetting } from '@/lib/types'
import type { ReminderEventType } from '@/lib/types'

function unwrap<T>(result: { data: T | null; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message)
  return result.data as T
}

const EVENT_ORDER: ReminderEventType[] = ['PROJECT_DEADLINE', 'TASK_DEADLINE', 'CONTENT', 'BIRTHDAY']

export async function listReminderSettings(): Promise<ReminderSetting[]> {
  const rows = unwrap(
    await supabase
      .from('medinfo_reminder_settings')
      .select('*')
      .order('event_type', { ascending: true })
      .order('days_before', { ascending: false }),
  ) as ReminderSetting[]
  return rows.sort((a, b) => EVENT_ORDER.indexOf(a.event_type) - EVENT_ORDER.indexOf(b.event_type) || b.days_before - a.days_before)
}

export interface ReminderSettingPatch {
  enabled?: boolean
  send_time?: string
}

export async function updateReminderSetting(id: string, patch: ReminderSettingPatch): Promise<ReminderSetting> {
  const clean: Record<string, unknown> = {}
  if (patch.enabled !== undefined) clean.enabled = patch.enabled
  if (patch.send_time !== undefined) {
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(patch.send_time)) {
      throw new Error('Format waktu harus HH:mm (contoh 08:00)')
    }
    clean.send_time = patch.send_time
  }
  return unwrap(
    await supabase.from('medinfo_reminder_settings').update(clean).eq('id', id).select('*').single(),
  )
}

export async function listReminderLogs(limit = 100): Promise<ReminderLog[]> {
  return unwrap(
    await supabase
      .from('medinfo_reminder_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit),
  )
}
