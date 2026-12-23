import type { ReminderSendResult } from '../../src/lib/domain/reminderRunner'

const FONNTE_ENDPOINT = 'https://api.fonnte.com/send'

/**
 * Mengirim pesan WhatsApp via Fonnte.
 * @param token FONNTE_TOKEN (hanya di server)
 * @param target nomor format 628xxxxxxxxxx (sudah dinormalkan)
 */
export async function sendWhatsApp(
  token: string,
  target: string,
  message: string,
): Promise<ReminderSendResult> {
  try {
    const body = new URLSearchParams({ target, message })
    const response = await fetch(FONNTE_ENDPOINT, {
      method: 'POST',
      headers: {
        Authorization: token,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body,
    })
    const text = await response.text()
    let ok = response.ok
    if (ok) {
      try {
        const json = JSON.parse(text) as { status?: boolean | string | number }
        if (json.status === false || json.status === 'false' || json.status === 0) ok = false
      } catch {
        // Respons bukan JSON: andalkan status HTTP.
      }
    }
    return { ok, response: text || `HTTP ${response.status}` }
  } catch (err) {
    return { ok: false, response: err instanceof Error ? err.message : String(err) }
  }
}
