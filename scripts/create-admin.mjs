// Membuat akun admin pertama (role PRESMA) menggunakan Supabase Admin API.
// Pemakaian:
//   npm run admin:create -- email@example.com "KataSandiKuat" "Nama Lengkap"
// Prasyarat: SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY ada di .env (tidak pernah di-commit).
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createClient } from '@supabase/supabase-js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const envPath = path.join(root, '.env')

function loadEnv(file) {
  if (!fs.existsSync(file)) return {}
  return Object.fromEntries(
    fs
      .readFileSync(file, 'utf8')
      .split(/\r?\n/)
      .filter((l) => l.includes('=') && !l.trim().startsWith('#'))
      .map((l) => {
        const i = l.indexOf('=')
        return [l.slice(0, i).trim(), l.slice(i + 1).trim().replace(/^["']|["']$/g, '')]
      }),
  )
}

const env = { ...loadEnv(envPath), ...process.env }
const [email, password, ...nameParts] = process.argv.slice(2)
const name = nameParts.join(' ').trim()

if (!email || !password) {
  console.error('Pemakaian: npm run admin:create -- email@example.com "KataSandiKuat" "Nama Lengkap"')
  process.exit(1)
}
if (password.length < 8) {
  console.error('Kata sandi minimal 8 karakter.')
  process.exit(1)
}
const url = env.SUPABASE_URL
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY
if (!url || !serviceKey) {
  console.error('SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY belum diisi di .env')
  process.exit(1)
}

const admin = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } })
const adminEmail = email.trim().toLowerCase()

const { data: created, error: createError } = await admin.auth.admin.createUser({
  email: adminEmail,
  password,
  email_confirm: true,
  user_metadata: { name: name || adminEmail.split('@')[0], medinfo_user: true },
})

let userId = created?.user?.id
if (createError) {
  if (/already been registered|already exists|email_exists/i.test(createError.message)) {
    // Cari user yang sudah ada lewat profil atau daftar user.
    const { data: prof } = await admin.from('medinfo_profiles').select('id').eq('email', adminEmail).maybeSingle()
    if (prof?.id) {
      userId = prof.id
    } else {
      const { data: list } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 })
      userId = list?.users?.find((u) => (u.email ?? '').toLowerCase() === adminEmail)?.id
    }
    if (!userId) {
      console.error('Gagal:', createError.message)
      process.exit(1)
    }
    console.log('User sudah ada, melanjutkan promosi role...')
  } else {
    console.error('Gagal membuat user:', createError.message)
    process.exit(1)
  }
}

// Pastikan profil ada (trigger hanya jalan untuk user baru dengan metadata medinfo_user).
const { data: existingProfile } = await admin
  .from('medinfo_profiles')
  .select('id')
  .eq('id', userId)
  .maybeSingle()

if (!existingProfile) {
  const { error: insertError } = await admin.from('medinfo_profiles').insert({
    id: userId,
    name: name || adminEmail.split('@')[0],
    email: adminEmail,
    role: 'PRESMA',
    is_active: true,
  })
  if (insertError) {
    console.error('Gagal membuat profil:', insertError.message)
    process.exit(1)
  }
} else {
  const { error: updateError } = await admin
    .from('medinfo_profiles')
    .update({ role: 'PRESMA', is_active: true, ...(name ? { name } : {}) })
    .eq('id', userId)
  if (updateError) {
    console.error('Gagal mempromosikan admin:', updateError.message)
    process.exit(1)
  }
}

console.log(`Admin siap: ${adminEmail} (role PRESMA). Silakan login di aplikasi.`)
