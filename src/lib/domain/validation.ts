/** Validasi domain umum (URL Drive, status, dll). */

const DRIVE_HOSTS = new Set(['drive.google.com', 'docs.google.com'])

/** URL dokumentasi harus https dan mengarah ke Google Drive/Docs. */
export function isValidDriveUrl(input: string | null | undefined): boolean {
  if (!input) return false
  try {
    const url = new URL(input.trim())
    if (url.protocol !== 'https:') return false
    return DRIVE_HOSTS.has(url.hostname.toLowerCase())
  } catch {
    return false
  }
}

/** Tautan umum (Canva/Figma/IG/Drive): wajib http(s). */
export function isValidHttpUrl(input: string | null | undefined): boolean {
  if (!input) return false
  try {
    const url = new URL(input.trim())
    return url.protocol === 'https:' || url.protocol === 'http:'
  } catch {
    return false
  }
}

export function normalizeUrl(input: string): string {
  return input.trim()
}
