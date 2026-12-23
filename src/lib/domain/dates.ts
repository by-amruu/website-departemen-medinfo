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

/** Tanggal ulang tahun pada tahun tertentu; 29 Feb jatuh ke 28 Feb di tahun non-kabisat. */
export function birthdayInYear(birthDate: string, year: number): string {
  const { month, day } = parseDateParts(birthDate)
  const isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
  const safeDay = month === 2 && day === 29 && !isLeap ? 28 : day
  return `${year}-${pad(month)}-${pad(safeDay)}`
}

/** Tanggal kejadian tahunan (bulan/tanggal) pada tahun tertentu, dengan penanganan 29 Feb. */
export function annualDateInYear(month: number, day: number, year: number): string {
  const isLeap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
  const safeDay = month === 2 && day === 29 && !isLeap ? 28 : day
  return `${year}-${pad(month)}-${pad(safeDay)}`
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
