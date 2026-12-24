const SESSION_EXPIRED_MESSAGE =
  'Sesi sampean wis entek utawa wis ora berlaku. Muati maning halamane, terus mlebu maning ya.'

export function errorMessage(err: unknown): string {
  const message = err instanceof Error ? err.message : String(err)
  if (/row-level security policy|jwt expired|invalid jwt|not authenticated/i.test(message)) {
    return 'Ora bisa mlebu: sesine wis ora berlaku. Muati maning halamane, terus mlebu maning ya.'
  }
  return message
}

export { SESSION_EXPIRED_MESSAGE }
