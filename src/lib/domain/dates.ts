/**
 * Helper tanggal berbasis WIB (UTC+7, tanpa DST). Tanggal direpresentasikan sebagai 'YYYY-MM-DD'.
 */

const WIB_OFFSET_MINUTES = 7 * 60

function pad(n: number): string {
  return String(n).padStart(2, '0')
}

export function isValidDateStr(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false
  const [y, m, d] = s.split('-').map(Number) as [number, number, number]
  const dt = new Date(Date.UTC(y, m - 1, d))
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d
}

export function parseDateParts(s: string): { year: number; month: number; day: number } {
  if (!isValidDateStr(s)) throw new Error(`Tanggal tidak valid: ${s}`)
  const [year, month, day] = s.split('-').map(Number) as [number, number, number]
  return { year, month, day }
}

/** Tanggal hari ini di WIB sebagai 'YYYY-MM-DD'. */
export function wibToday(now: Date = new Date()): string {
  const shifted = new Date(now.getTime() + WIB_OFFSET_MINUTES * 60_000)
  return `${shifted.getUTCFullYear()}-${pad(shifted.getUTCMonth() + 1)}-${pad(shifted.getUTCDate())}`
}

/** Jam saat ini di WIB sebagai 'HH:mm'. */
export function wibTime(now: Date = new Date()): string {
  const shifted = new Date(now.getTime() + WIB_OFFSET_MINUTES * 60_000)
  return `${pad(shifted.getUTCHours())}:${pad(shifted.getUTCMinutes())}`
}

export function addDays(dateStr: string, days: number): string {
  const { year, month, day } = parseDateParts(dateStr)
  const dt = new Date(Date.UTC(year, month - 1, day + days))
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`
}

/** Selisih hari (b - a). */
export function diffDays(a: string, b: string): number {
  const pa = parseDateParts(a)
  const pb = parseDateParts(b)
  const ua = Date.UTC(pa.year, pa.month - 1, pa.day)
  const ub = Date.UTC(pb.year, pb.month - 1, pb.day)
  return Math.round((ub - ua) / 86_400_000)
}

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
}

/** Tanggal kejadian tahunan (bulan/tanggal) pada tahun tertentu, dengan penanganan 29 Feb. */
export function annualDateInYear(month: number, day: number, year: number): string {
  const safeDay = month === 2 && day === 29 && !isLeapYear(year) ? 28 : day
  return `${year}-${pad(month)}-${pad(safeDay)}`
}

/** Validasi tanggal + bulan lahir tanpa tahun (29 Feb diizinkan). */
export function isValidBirthdayMonthDay(month: number, day: number): boolean {
  if (!Number.isInteger(month) || !Number.isInteger(day)) return false
  if (month < 1 || month > 12) return false
  if (day < 1) return false
  const maxDay = month === 2 ? 29 : [4, 6, 9, 11].includes(month) ? 30 : 31
  return day <= maxDay
}

/** Jumlah hari maksimum dalam sebuah bulan (29 untuk Februari). */
export function maxDayInMonth(month: number): number {
  if (month === 2) return 29
  return [4, 6, 9, 11].includes(month) ? 30 : 31
}

export interface NextBirthday {
  /** Tanggal ulang tahun berikutnya (YYYY-MM-DD). */
  next_date: string
  /** Selisih hari dari `today` (0 = hari ini). */
  days_until: number
}

/**
 * Ulang tahun berikutnya dari tanggal+bulan lahir (tanpa tahun).
 * 29 Feb dirayakan 28 Feb pada tahun non-kabisat. Jika tahun ini sudah lewat, pakai tahun depan.
 */
export function nextBirthday(month: number, day: number, today: string): NextBirthday {
  const [year] = today.split('-').map(Number) as [number, number, number]
  let next = annualDateInYear(month, day, year)
  if (next < today) next = annualDateInYear(month, day, year + 1)
  return { next_date: next, days_until: diffDays(today, next) }
}

/** Mengubah timestamp ISO ke 'YYYY-MM-DD' dalam WIB. */
export function isoToWibDate(iso: string): string {
  return wibToday(new Date(iso))
}

const BULAN = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
]

/** Format tanggal Indonesia: '2026-05-02' -> '2 Mei 2026'. */
export function formatDateId(dateStr: string): string {
  const { year, month, day } = parseDateParts(dateStr)
  return `${day} ${BULAN[month - 1]} ${year}`
}

/** Format tanggal + bulan tanpa tahun: (8, 17) -> '17 Agustus'. */
export function formatDayMonthId(month: number, day: number): string {
  const label = BULAN[month - 1] ?? String(month)
  return `${day} ${label}`
}
