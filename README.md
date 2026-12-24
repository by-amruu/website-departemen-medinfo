# Website Departemen Media dan Informasi

Website internal Departemen Media dan Informasi (Medinfo) untuk mengelola program kerja, tugas, hari besar, data ulang tahun anggota BEM, serta tautan dokumentasi Google Drive dalam satu tempat.

## Fitur Utama

- **Dashboard:** Ringkasan proker yang sedang berjalan, tenggat proker terdekat, ulang tahun anggota BEM 30 hari ke depan, hari besar yang akan datang, dan pengingat harian (H-3, H-1, H-0).
- **Program Kerja & Tugas:** Daftar proker (BEM & Medinfo), status, prioritas, progres, daftar tugas, dan riwayat update.
- **Hari Besar:** Kalender hari besar nasional dan internasional yang otomatis muncul di Dashboard saat tanggalnya dekat.
- **Ulang Tahun & Anggota BEM:** Direktori anggota BEM (nama lengkap, jabatan, tanggal dan bulan lahir) yang otomatis diurutkan dari ulang tahun terdekat, lengkap dengan penanda status desain ucapan tahunan.
- **Dokumentasi:** Kumpulan tautan folder dan berkas Google Drive yang dapat dikategorikan dan ditautkan ke proker.

## Tech Stack

- **Frontend:** Vue 3, Vite, TypeScript, Tailwind CSS v4, Pinia, Vue Router, GSAP
- **Backend & Auth:** Supabase (PostgreSQL, Supabase Auth, Row Level Security)
- **Hosting:** Vercel (static frontend)

## Struktur Direktori

```text
scripts/
  create-admin.mjs          # Script lokal untuk membuat/mempromosikan akun admin
supabase/migrations/        # Skema SQL, RLS policy, dan trigger database
src/
  components/               # Komponen UI bersama (dialog, toast)
  lib/domain/               # Logika domain murni & utilitas tanggal/workflow
  lib/services/             # Akses data ke Supabase
  stores/                   # State manajemen (Pinia)
  views/                    # Halaman aplikasi
tests/                      # Unit test (Vitest)
vercel.json                 # Konfigurasi build, SPA rewrite, dan security headers
```

## Menjalankan Lokal

```bash
npm install
cp .env.example .env
npm run dev
```

Perintah lain yang tersedia:

```bash
npm test          # Menjalankan unit test
npm run typecheck # Cek tipe TypeScript
npm run build     # Build produksi
```

## Environment Variables

Salin `.env.example` menjadi `.env` dan isi nilainya:

| Variabel | Dipakai di | Keterangan |
|---|---|---|
| `VITE_SUPABASE_URL` | Frontend | URL project Supabase |
| `VITE_SUPABASE_ANON_KEY` | Frontend | Anon public key Supabase |
| `SUPABASE_URL` | Script lokal | URL project Supabase untuk `npm run admin:create` |
| `SUPABASE_SERVICE_ROLE_KEY` | Script lokal | Service role key (rahasia, jangan pernah diberi prefix `VITE_`) |

## Setup Database & Deploy

1. Jalankan file SQL di `supabase/migrations/` secara berurutan (`0001` hingga `0005`) melalui **SQL Editor** Supabase.
2. Pastikan **Email** provider aktif di **Authentication -> Providers**, dan matikan pendaftaran publik (**Allow new users to sign up** nonaktif).
3. Buat akun admin pertama secara lokal:
   ```bash
   npm run admin:create -- email@example.com "KataSandiKuat" "Nama Lengkap"
   ```
4. Untuk deploy ke Vercel, hubungkan repo ini, pilih preset Vite, lalu isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` di **Environment Variables**.

## Keamanan

- Jangan pernah meng-commit file `.env` atau menaruh `SUPABASE_SERVICE_ROLE_KEY` di frontend (tanpa prefix `VITE_`).
- Akses data dilindungi oleh Row Level Security (RLS) dan guard trigger di database.
- Pendaftaran publik di Supabase Auth harus tetap nonaktif karena aplikasi ini khusus untuk pengurus internal.
