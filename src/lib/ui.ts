const SESSION_EXPIRED_MESSAGE =
  'Sesi login sudah berakhir atau tidak valid. Silakan muat ulang halaman lalu masuk lagi.'

export function errorMessage(err: unknown): string {
  const message = err instanceof Error ? err.message : String(err)
  if (/row-level security policy|jwt expired|invalid jwt|not authenticated/i.test(message)) {
    return 'Akses ditolak: sesi login tidak valid atau sudah berakhir. Silakan muat ulang halaman lalu masuk lagi.'
  }
  return message
}

export { SESSION_EXPIRED_MESSAGE }
