const SESSION_EXPIRED_MESSAGE =
  'Sesi kamu sudah habis atau tidak berlaku lagi. Muat ulang halamannya, lalu masuk lagi ya.'

export function errorMessage(err: unknown): string {
  const message = err instanceof Error ? err.message : String(err)
  if (/row-level security policy|jwt expired|invalid jwt|not authenticated/i.test(message)) {
    return 'Tidak bisa masuk: sesinya sudah tidak berlaku. Muat ulang halamannya, lalu masuk lagi ya.'
  }
  return message
}

export { SESSION_EXPIRED_MESSAGE }
