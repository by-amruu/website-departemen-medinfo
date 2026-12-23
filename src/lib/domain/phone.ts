/**
 * Menormalkan nomor WhatsApp Indonesia ke format internasional tanpa "+" (62xxxxxxxxxx).
 * Mengembalikan null bila tidak valid.
 */
export function normalizePhoneWa(input: string | null | undefined): string | null {
  if (!input) return null
  let digits = String(input).replace(/[\s\-().]/g, '')
  if (digits.startsWith('+')) digits = digits.slice(1)
  if (!/^\d+$/.test(digits)) return null

  if (digits.startsWith('0')) digits = '62' + digits.slice(1)
  else if (digits.startsWith('8')) digits = '62' + digits

  if (!digits.startsWith('62')) return null
  // Nomor seluler Indonesia: 62 diikuti 8xx, panjang total wajar 10-15 digit.
  if (!/^628\d{7,12}$/.test(digits)) return null
  return digits
}
