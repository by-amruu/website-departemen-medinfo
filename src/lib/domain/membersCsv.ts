import { isValidDateStr } from './dates'
import { normalizePhoneWa } from './phone'
import type { Role } from '../types'

export interface ImportMemberRow {
  row: number
  name: string
  email: string
  phone_wa: string | null
  birth_date: string | null
  role: Role
}

export interface ImportRowError {
  row: number
  message: string
}

export interface MemberImportResult {
  rows: ImportMemberRow[]
  errors: ImportRowError[]
}

/** Memecah teks CSV menjadi baris-baris sel dengan dukungan kutip ganda dan baris baru di dalam kutip. */
export function parseCsvText(text: string, delimiter?: string): string[][] {
  const input = text.replace(/^\uFEFF/, '')
  const delim = delimiter ?? detectDelimiter(input)
  const rows: string[][] = []
  let row: string[] = []
  let cell = ''
  let inQuotes = false

  for (let i = 0; i < input.length; i++) {
    const ch = input[i]!
    if (inQuotes) {
      if (ch === '"') {
        if (input[i + 1] === '"') {
          cell += '"'
          i++
        } else {
          inQuotes = false
        }
      } else {
        cell += ch
      }
      continue
    }

    if (ch === '"' && cell === '') {
      inQuotes = true
    } else if (ch === delim) {
      row.push(cell)
      cell = ''
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && input[i + 1] === '\n') i++
      row.push(cell)
      cell = ''
      rows.push(row)
      row = []
    } else {
      cell += ch
    }
  }

  if (cell !== '' || row.length > 0) {
    row.push(cell)
    rows.push(row)
  }

  return rows.filter((r) => r.some((c) => c.trim() !== ''))
}

export function detectDelimiter(text: string): string {
  const firstLine = text.replace(/^\uFEFF/, '').split(/\r?\n/, 1)[0] ?? ''
  const counts: Record<string, number> = { ',': 0, ';': 0, '\t': 0 }
  let inQuotes = false
  for (const ch of firstLine) {
    if (ch === '"') inQuotes = !inQuotes
    else if (!inQuotes && ch in counts) counts[ch]!++
  }
  let best = ','
  for (const d of [';', '\t', ',']) {
    if (counts[d]! > counts[best]!) best = d
  }
  return best
}

const HEADER_ALIASES: Record<string, string[]> = {
  name: ['nama', 'name', 'nama lengkap', 'nama_lengkap'],
  email: ['email', 'e-mail', 'surel'],
  phone_wa: ['no_wa', 'no wa', 'nowa', 'wa', 'whatsapp', 'nomor wa', 'nomor_wa', 'no_hp', 'no hp', 'phone', 'telepon', 'hp'],
  birth_date: ['tanggal_lahir', 'tgl_lahir', 'tgl lahir', 'birth_date', 'birthdate', 'tanggal lahir'],
  role: ['role', 'jabatan', 'peran'],
}

function normalizeHeader(h: string): string {
  return h.trim().toLowerCase().replace(/\s+/g, ' ')
}

const ROLE_MAP: Record<string, Role> = {
  presma: 'PRESMA',
  'presiden mahasiswa': 'PRESMA',
  presiden: 'PRESMA',
  wapresma: 'WAPRESMA',
  'wakil presiden mahasiswa': 'WAPRESMA',
  'wakil presiden': 'WAPRESMA',
  wapres: 'WAPRESMA',
  kadep: 'KADEP',
  'kepala departemen': 'KADEP',
  kepala: 'KADEP',
  anggota: 'ANGGOTA',
  'anggota medinfo': 'ANGGOTA',
  member: 'ANGGOTA',
}

/** Menerima YYYY-MM-DD, DD/MM/YYYY, DD-MM-YYYY, atau DD.MM.YYYY. */
export function parseFlexibleDate(input: string | null | undefined): string | null {
  if (!input) return null
  const s = input.trim()
  if (!s) return null
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return isValidDateStr(s) ? s : null
  const m = /^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4})$/.exec(s)
  if (!m) return null
  const day = Number(m[1])
  const month = Number(m[2])
  const year = Number(m[3])
  const iso = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
  return isValidDateStr(iso) ? iso : null
}

export function parseRole(input: string | null | undefined): Role | null {
  const s = (input ?? '').trim().toLowerCase()
  if (!s) return 'ANGGOTA'
  return ROLE_MAP[s] ?? null
}

export function isEmailValid(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

/**
 * Mengubah teks CSV/TSV spreadsheet anggota menjadi baris siap impor.
 * Kolom wajib: nama, email. Opsional: no_wa, tanggal_lahir, role (default ANGGOTA).
 */
export function parseMembersCsv(text: string): MemberImportResult {
  const table = parseCsvText(text)
  const rows: ImportMemberRow[] = []
  const errors: ImportRowError[] = []

  if (table.length === 0) {
    return { rows, errors: [{ row: 0, message: 'File kosong' }] }
  }

  const header = table[0]!.map(normalizeHeader)
  const indexOf = (field: string): number => {
    const aliases = HEADER_ALIASES[field] ?? []
    return header.findIndex((h) => aliases.includes(h))
  }
  const col = {
    name: indexOf('name'),
    email: indexOf('email'),
    phone_wa: indexOf('phone_wa'),
    birth_date: indexOf('birth_date'),
    role: indexOf('role'),
  }

  if (col.name < 0 || col.email < 0) {
    return {
      rows,
      errors: [{ row: 1, message: 'Header wajib memuat kolom "nama" dan "email"' }],
    }
  }

  const seenEmails = new Set<string>()

  for (let i = 1; i < table.length; i++) {
    const line = table[i]!
    const rowNumber = i + 1
    const get = (idx: number): string => (idx >= 0 ? (line[idx] ?? '').trim() : '')

    const name = get(col.name)
    const email = get(col.email).toLowerCase()
    const rowErrors: string[] = []

    if (!name) rowErrors.push('Nama wajib diisi')
    if (!email) rowErrors.push('Email wajib diisi')
    else if (!isEmailValid(email)) rowErrors.push(`Email tidak valid: ${email}`)
    else if (seenEmails.has(email)) rowErrors.push(`Email duplikat: ${email}`)

    let phone: string | null = null
    const rawPhone = get(col.phone_wa)
    if (rawPhone) {
      phone = normalizePhoneWa(rawPhone)
      if (!phone) rowErrors.push(`Nomor WhatsApp tidak valid: ${rawPhone}`)
    }

    let birthDate: string | null = null
    const rawBirth = get(col.birth_date)
    if (rawBirth) {
      birthDate = parseFlexibleDate(rawBirth)
      if (!birthDate) rowErrors.push(`Tanggal lahir tidak valid: ${rawBirth}`)
    }

    let role: Role | null = 'ANGGOTA'
    const rawRole = get(col.role)
    if (rawRole) {
      role = parseRole(rawRole)
      if (!role) rowErrors.push(`Role tidak dikenal: ${rawRole}`)
    }

    if (rowErrors.length > 0 || !role) {
      errors.push({ row: rowNumber, message: rowErrors.join('; ') })
      continue
    }

    seenEmails.add(email)
    rows.push({ row: rowNumber, name, email, phone_wa: phone, birth_date: birthDate, role })
  }

  return { rows, errors }
}
