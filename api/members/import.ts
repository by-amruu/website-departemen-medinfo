import type { VercelRequest, VercelResponse } from '@vercel/node'
import {
  HttpError,
  getAdminClient,
  getBody,
  requireAdmin,
  sendError,
} from '../_lib/supabaseAdmin'
import { parseMembersCsv, type ImportMemberRow } from '../../src/lib/domain/membersCsv'
import { randomBytes } from 'node:crypto'

interface ImportBody {
  csv?: string
  defaultPassword?: string
}

export interface ImportedCredential {
  row: number
  name: string
  email: string
  role: string
  password: string
}

function generatePassword(): string {
  return `Medinfo-${randomBytes(5).toString('hex')}`
}

/**
 * POST /api/members/import
 * Body: { csv: string, defaultPassword?: string }
 * Membuat akun auth + profil anggota dari CSV. Hanya Presma/Wapresma/Kadep aktif.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    res.status(405).json({ error: 'Metode tidak diizinkan' })
    return
  }

  try {
    const admin = getAdminClient()
    await requireAdmin(req, admin)

    const body = getBody<ImportBody>(req)
    if (!body.csv || typeof body.csv !== 'string') {
      throw new HttpError(400, 'Field "csv" wajib diisi')
    }
    if (body.defaultPassword !== undefined && body.defaultPassword !== '' && body.defaultPassword.length < 8) {
      throw new HttpError(400, 'Kata sandi default minimal 8 karakter')
    }

    const parsed = parseMembersCsv(body.csv)
    const failures: { row: number; message: string }[] = [...parsed.errors]
    const credentials: ImportedCredential[] = []

    for (const row of parsed.rows) {
      const outcome = await createMember(admin, row, body.defaultPassword)
      if (outcome.ok) credentials.push(outcome.credential)
      else failures.push({ row: row.row, message: outcome.message })
    }

    failures.sort((a, b) => a.row - b.row)
    res.status(200).json({
      total_rows: parsed.rows.length + parsed.errors.length,
      created: credentials.length,
      failed: failures.length,
      credentials,
      failures,
    })
  } catch (err) {
    sendError(res, err)
  }
}

async function createMember(
  admin: ReturnType<typeof getAdminClient>,
  row: ImportMemberRow,
  defaultPassword?: string,
): Promise<{ ok: true; credential: ImportedCredential } | { ok: false; message: string }> {
  const { data: existing } = await admin
    .from('medinfo_profiles')
    .select('id')
    .eq('email', row.email)
    .maybeSingle()
  if (existing) return { ok: false, message: `Email sudah terdaftar: ${row.email}` }

  const password = defaultPassword && defaultPassword.length >= 8 ? defaultPassword : generatePassword()

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email: row.email,
    password,
    email_confirm: true,
    user_metadata: { name: row.name, medinfo_user: true },
  })
  if (createError || !created.user) {
    return { ok: false, message: `Gagal membuat akun: ${createError?.message ?? 'unknown error'}` }
  }

  const { error: profileError } = await admin
    .from('medinfo_profiles')
    .update({
      name: row.name,
      phone_wa: row.phone_wa,
      birth_date: row.birth_date,
      role: row.role,
    })
    .eq('id', created.user.id)

  if (profileError) {
    return {
      ok: false,
      message: `Akun dibuat tetapi gagal melengkapi profil (${row.email}): ${profileError.message}`,
    }
  }

  return {
    ok: true,
    credential: { row: row.row, name: row.name, email: row.email, role: row.role, password },
  }
}
