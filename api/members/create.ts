import type { VercelRequest, VercelResponse } from '@vercel/node'
import {
  HttpError,
  getAdminClient,
  getBody,
  requireAdmin,
  sendError,
} from '../_lib/supabaseAdmin'
import { isValidDateStr } from '../../src/lib/domain/dates'
import { normalizePhoneWa } from '../../src/lib/domain/phone'
import { isEmailValid } from '../../src/lib/domain/membersCsv'
import type { Profile, Role } from '../../src/lib/types'

const ALLOWED_ROLES: Role[] = ['PRESMA', 'WAPRESMA', 'KADEP', 'ANGGOTA']

interface CreateBody {
  name?: string
  email?: string
  password?: string
  role?: string
  phone_wa?: string | null
  birth_date?: string | null
}

/**
 * POST /api/members/create
 * Body: { name, email, password, role, phone_wa?, birth_date? }
 * Mendaftarkan akun Medinfo baru (auth + profil). Hanya Presma/Wapresma/Kadep aktif.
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

    const body = getBody<CreateBody>(req)
    const name = (body.name ?? '').trim()
    const email = (body.email ?? '').trim().toLowerCase()
    const password = body.password ?? ''
    const role = (body.role ?? 'ANGGOTA') as Role

    if (!name) throw new HttpError(400, 'Nama wajib diisi')
    if (!email) throw new HttpError(400, 'Email wajib diisi')
    if (!isEmailValid(email)) throw new HttpError(400, 'Email tidak valid')
    if (password.length < 8) throw new HttpError(400, 'Kata sandi minimal 8 karakter')
    if (!ALLOWED_ROLES.includes(role)) throw new HttpError(400, 'Role tidak dikenal')

    let phoneWa: string | null = null
    if (body.phone_wa && body.phone_wa.trim() !== '') {
      phoneWa = normalizePhoneWa(body.phone_wa)
      if (!phoneWa) throw new HttpError(400, 'Nomor WhatsApp tidak valid (contoh: 081234567890)')
    }

    let birthDate: string | null = null
    if (body.birth_date && body.birth_date.trim() !== '') {
      birthDate = body.birth_date.trim()
      if (!isValidDateStr(birthDate)) throw new HttpError(400, 'Tanggal lahir tidak valid')
    }

    const { data: existing } = await admin
      .from('medinfo_profiles')
      .select('id')
      .eq('email', email)
      .maybeSingle()
    if (existing) throw new HttpError(409, `Email sudah terdaftar: ${email}`)

    const { data: created, error: createError } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { name, medinfo_user: true },
    })
    if (createError || !created.user) {
      const message = /already been registered|already exists|email_exists/i.test(createError?.message ?? '')
        ? `Email sudah terdaftar di auth: ${email}`
        : `Gagal membuat akun: ${createError?.message ?? 'unknown error'}`
      throw new HttpError(400, message)
    }

    // Trigger auth biasanya sudah membuat profil (role ANGGOTA); lengkapi datanya.
    const { data: updated, error: updateError } = await admin
      .from('medinfo_profiles')
      .update({ name, phone_wa: phoneWa, birth_date: birthDate, role, is_active: true })
      .eq('id', created.user.id)
      .select('*')
      .maybeSingle()
    if (updateError) {
      throw new HttpError(500, `Akun dibuat tetapi gagal melengkapi profil: ${updateError.message}`)
    }

    let member = updated as Profile | null
    if (!member) {
      const { data: inserted, error: insertError } = await admin
        .from('medinfo_profiles')
        .insert({
          id: created.user.id,
          name,
          email,
          phone_wa: phoneWa,
          birth_date: birthDate,
          role,
          is_active: true,
        })
        .select('*')
        .single()
      if (insertError) {
        throw new HttpError(500, `Akun dibuat tetapi gagal membuat profil: ${insertError.message}`)
      }
      member = inserted as Profile
    }

    res.status(201).json({ member })
  } catch (err) {
    sendError(res, err)
  }
}
