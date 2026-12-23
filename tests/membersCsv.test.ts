import { describe, it, expect } from 'vitest'
import { parseMembersCsv, parseFlexibleDate, parseCsvText } from '@/lib/domain/membersCsv'

describe('parseCsvText', () => {
  it('mendukung kutip, koma di dalam kutip, dan kutip ganda', () => {
    const rows = parseCsvText('nama,catatan\n"Budi, S.Kom","Kata ""halo"""\nAni,ok')
    expect(rows).toEqual([
      ['nama', 'catatan'],
      ['Budi, S.Kom', 'Kata "halo"'],
      ['Ani', 'ok'],
    ])
  })

  it('mendeteksi delimiter titik koma (spreadsheet lokal Indonesia)', () => {
    const rows = parseCsvText('nama;email\nBudi;budi@example.com')
    expect(rows).toEqual([
      ['nama', 'email'],
      ['Budi', 'budi@example.com'],
    ])
  })
})

describe('parseMembersCsv', () => {
  it('memetakan kolom Indonesia dan menormalkan nilai', () => {
    const csv = [
      'Nama;Email;No WA;Tanggal Lahir;Role',
      'Budi Santoso;BUDI@Example.com;0812-3456-7890;17/08/2001;Anggota',
      'Siti Aminah;siti@example.com;+62 813 1111 2222;2004-02-29;Kepala Departemen',
      'Rudi;rudi@example.com;;29/02/2004;Presma',
    ].join('\n')

    const result = parseMembersCsv(csv)
    expect(result.errors).toEqual([])
    expect(result.rows).toEqual([
      { row: 2, name: 'Budi Santoso', email: 'budi@example.com', phone_wa: '6281234567890', birth_date: '2001-08-17', role: 'ANGGOTA' },
      { row: 3, name: 'Siti Aminah', email: 'siti@example.com', phone_wa: '6281311112222', birth_date: '2004-02-29', role: 'KADEP' },
      { row: 4, name: 'Rudi', email: 'rudi@example.com', phone_wa: null, birth_date: '2004-02-29', role: 'PRESMA' },
    ])
  })

  it('default role ANGGOTA bila kolom role kosong', () => {
    const result = parseMembersCsv('nama,email\nAni,ani@example.com')
    expect(result.errors).toEqual([])
    expect(result.rows[0]!.role).toBe('ANGGOTA')
  })

  it('mengenali role Wapresma dan variasinya', () => {
    const csv = [
      'nama,email,role',
      'A,a@example.com,Wapresma',
      'B,b@example.com,Wakil Presiden Mahasiswa',
      'C,c@example.com,Anggota Medinfo',
    ].join('\n')
    const result = parseMembersCsv(csv)
    expect(result.errors).toEqual([])
    expect(result.rows.map((r) => r.role)).toEqual(['WAPRESMA', 'WAPRESMA', 'ANGGOTA'])
  })

  it('melaporkan error per baris tanpa menggagalkan baris lain', () => {
    const csv = [
      'nama,email,no_wa,tanggal_lahir,role',
      ',kosong@example.com,081234567890,,',
      'Email Salah,bukan-email,,,',
      'Duplikat,dup@example.com,,,',
      'Duplikat Lagi,dup@example.com,,,',
      'HP Salah,hp@example.com,12345,,',
      'Tanggal Salah,tgl@example.com,,31/02/2001,',
      'Role Salah,role@example.com,,,admin',
      'Valid,valid@example.com,081234567890,01-05-2000,anggota',
    ].join('\n')

    const result = parseMembersCsv(csv)
    expect(result.rows).toHaveLength(2)
    expect(result.rows.map((r) => r.email)).toEqual(['dup@example.com', 'valid@example.com'])
    expect(result.errors.map((e) => e.row)).toEqual([2, 3, 5, 6, 7, 8])
    expect(result.errors.some((e) => /duplikat/i.test(e.message))).toBe(true)
  })

  it('menolak file tanpa kolom wajib', () => {
    const result = parseMembersCsv('nama;whatsapp\nAni;081234567890')
    expect(result.rows).toEqual([])
    expect(result.errors[0]!.message).toMatch(/Header wajib/)
  })
})

describe('parseFlexibleDate', () => {
  it('menerima beberapa format', () => {
    expect(parseFlexibleDate('2001-08-17')).toBe('2001-08-17')
    expect(parseFlexibleDate('17/08/2001')).toBe('2001-08-17')
    expect(parseFlexibleDate('17-08-2001')).toBe('2001-08-17')
    expect(parseFlexibleDate('17.08.2001')).toBe('2001-08-17')
    expect(parseFlexibleDate('31/02/2001')).toBeNull()
    expect(parseFlexibleDate('')).toBeNull()
  })
})
