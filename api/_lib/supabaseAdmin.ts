import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { VercelRequest } from '@vercel/node'
import type { Profile } from '../../src/lib/types'
import { isAdmin } from '../../src/lib/domain/permissions'

export class HttpError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

/** Klien service role — hanya untuk server. Jangan pernah dipakai di kode frontend. */
export function getAdminClient(): SupabaseClient {
  const url = process.env.SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) {
    throw new HttpError(500, 'Environment SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY belum diatur')
  }
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

export function getBearerToken(req: VercelRequest): string | null {
  const header = req.headers.authorization ?? ''
  const match = /^Bearer\s+(.+)$/i.exec(Array.isArray(header) ? header[0] ?? '' : header)
  return match?.[1]?.trim() || null
}

export function getBody<T = Record<string, unknown>>(req: VercelRequest): T {
  if (req.body && typeof req.body === 'object') return req.body as T
  if (typeof req.body === 'string') {
    try {
      return JSON.parse(req.body) as T
    } catch {
      throw new HttpError(400, 'Body JSON tidak valid')
    }
  }
  return {} as T
}

export function sendError(res: { status: (code: number) => { json: (body: unknown) => void } }, err: unknown) {
  if (err instanceof HttpError) {
    res.status(err.status).json({ error: err.message })
    return
  }
  const message = err instanceof Error ? err.message : 'Terjadi kesalahan server'
  res.status(500).json({ error: message })
}

/** Memverifikasi JWT pemanggil lalu memastikan ia admin aktif (Presma/Kadep). */
export async function requireAdmin(
  req: VercelRequest,
  admin: SupabaseClient,
): Promise<Profile> {
  const token = getBearerToken(req)
  if (!token) throw new HttpError(401, 'Token tidak ditemukan')

  const { data, error } = await admin.auth.getUser(token)
  if (error || !data.user) throw new HttpError(401, 'Sesi tidak valid atau kedaluwarsa')

  const { data: profile, error: profileError } = await admin
    .from('medinfo_profiles')
    .select('*')
    .eq('id', data.user.id)
    .maybeSingle()
  if (profileError) throw new HttpError(500, profileError.message)
  if (!profile) throw new HttpError(403, 'Profil tidak ditemukan')

  const p = profile as Profile
  if (!isAdmin(p)) throw new HttpError(403, 'Hanya Presma/Wapresma/Kadep aktif yang dapat melakukan aksi ini')
  return p
}
