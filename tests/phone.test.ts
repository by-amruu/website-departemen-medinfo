import { describe, it, expect } from 'vitest'
import { normalizePhoneWa } from '@/lib/domain/phone'

describe('normalizePhoneWa', () => {
  it('mengubah awalan 08 menjadi 628', () => {
    expect(normalizePhoneWa('081234567890')).toBe('6281234567890')
  })

  it('menerima format +62 dengan spasi/strip', () => {
    expect(normalizePhoneWa('+62 812-3456-7890')).toBe('6281234567890')
  })

  it('menerima awalan 8 tanpa 0', () => {
    expect(normalizePhoneWa('81234567890')).toBe('6281234567890')
  })

  it('mempertahankan format 62 yang sudah benar', () => {
    expect(normalizePhoneWa('6281234567890')).toBe('6281234567890')
  })

  it('menolak input kosong atau non-digit', () => {
    expect(normalizePhoneWa('')).toBeNull()
    expect(normalizePhoneWa(null)).toBeNull()
    expect(normalizePhoneWa('abcdef')).toBeNull()
  })

  it('menolak nomor non-seluler / terlalu pendek', () => {
    expect(normalizePhoneWa('0212345678')).toBeNull()
    expect(normalizePhoneWa('0812')).toBeNull()
    expect(normalizePhoneWa('62812345678901234567')).toBeNull()
  })
})
