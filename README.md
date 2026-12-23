# Website Departemen Media dan Informasi

Aplikasi internal Departemen Media dan Informasi (Medinfo) BEM untuk:
- tracking program kerja (proker BEM & Medinfo) beserta tugas dan progres,
- penugasan konten hari besar nasional/internasional,
- penugasan ucapan ulang tahun anggota (otomatis dari data anggota),
- arsip tautan dokumentasi Google Drive,
- pengingat otomatis via WhatsApp (Fonnte) untuk deadline proker, tugas, konten, dan ulang tahun.

**Repo:** https://github.com/by-amruu/website-departemen-medinfo
**Database:** memakai project Supabase yang sama dengan project portofolio. Semua objek database diberi prefix `medinfo_` (tabel, fungsi, trigger, index, policy) agar tidak bentrok.

## Status Implementasi

Tahap fungsional (backend/data layer) sudah berjalan dan teruji:

| Fase | Cakupan | Status |
|---|---|---|
| 0 | Scaffold Vue 3 + Vite + TypeScript + Tailwind, konfigurasi Vercel | ✅ |
| 1 | Skema database `medinfo_*` + RLS + guard trigger, auth Supabase, profil, manajemen akun anggota (form tambah akun + impor CSV/Excel via API) | ✅ |
| 2 | Layanan proker, tugas, riwayat update, aturan transisi status | ✅ |
| 3 | Layanan hari besar & ulang tahun otomatis | ✅ |
| 4 | Layanan tautan dokumentasi Google Drive (validasi URL Drive) | ✅ |
| 5 | Engine reminder WhatsApp (Fonnte) + log idempotent (kode siap; **integrasi & pengaktifan cron dikerjakan paling akhir**) | ⏳ ditunda ke akhir |
| 6 | UI fungsional semua modul (login, dashboard, proker, hari besar, ulang tahun + impor CSV, dokumentasi, anggota/akun, pengaturan reminder, profil) | ✅ (fungsional, belum diuji end-to-end ke Supabase nyata) |
| 7 | Uji end-to-end dengan Supabase bersama + deploy Vercel (+ custom domain) | ⏳ menunggu kredensial/akses |

UI fungsional (belum dipoles). Semua fungsi data tersedia sebagai service di `src/lib/services/`, domain logic murni di `src/lib/domain/`, dan halaman Vue di `src/views/`. Skill desain UI (lihat bagian Skill UI) tersimpan di `.opencode/skills/`.

## Tech Stack

- **Frontend:** Vue 3, Vite, TypeScript, Tailwind CSS v4, Pinia, Vue Router
- **Database & Auth:** Supabase (Postgres + Supabase Auth + RLS)
- **API serverless:** Vercel Functions (`/api`) — untuk pendaftaran akun & impor anggota (service role) dan cron reminder
- **WhatsApp Gateway:** Fonnte
- **Scheduler:** Vercel Cron (harian 01:00 UTC = 08:00 WIB)
- **Hosting:** Vercel (free tier) dengan repo di GitHub

## Struktur Direktori

```
api/
  _lib/supabaseAdmin.ts     # klien service role, verifikasi JWT + admin
  _lib/fonnte.ts            # pengirim WhatsApp via Fonnte
  members/create.ts         # POST /api/members/create (daftarkan akun Medinfo baru)
  members/import.ts         # POST /api/members/import (impor anggota dari CSV)
  cron/reminders.ts         # GET/POST /api/cron/reminders (dipanggil Vercel Cron)
src/
  lib/domain/               # logika murni + unit test (tanpa Supabase)
    dates.ts                # utilitas tanggal WIB, ulang tahun (29 Feb)
    phone.ts                # normalisasi nomor WA ke 62xxxxxxxxxx
    permissions.ts          # matriks izin (Presma/Wapresma/Kadep = admin)
    membersCsv.ts           # parser CSV/TSV + validasi baris anggota
    workflow.ts             # transisi status proker/tugas/konten/ulang tahun
    assignments.ts          # generate penugasan konten & ulang tahun tahunan
    validation.ts           # validasi URL Drive & URL umum
    reminders.ts            # perencanaan reminder (4 jenis event)
    reminderRunner.ts       # eksekusi reminder idempotent + retry
  lib/services/             # akses data Supabase (dipakai UI nanti)
    profiles.ts, projects.ts, importantDays.ts, birthdays.ts,
    driveLinks.ts, reminders.ts
  stores/auth.ts            # sesi & profil pengguna (Pinia)
  lib/supabase.ts           # klien Supabase (anon key)
supabase/migrations/0001_init.sql         # skema lengkap (prefix medinfo_) + RLS + seed pengaturan reminder
supabase/migrations/0002_wapresma_role.sql # tambah role WAPRESMA (admin) + update helper medinfo_is_admin()
.opencode/skills/          # skill desain UI: frontend-design, ui-ux-pro-max, design-taste-frontend
tests/                      # 45 unit test (Vitest)
vercel.json                 # build, rewrite SPA (cron diaktifkan saat integrasi Fonnte)
```

## Menjalankan Lokal

```bash
npm install
cp .env.example .env   # isi nilainya
npm run dev            # http://localhost:5173
npm test               # unit test
npm run typecheck
npm run build
```

## Setup Supabase (Project Bersama Portofolio)

1. Buka project Supabase yang sudah ada (dipakai bersama portofolio).
2. Buka **SQL Editor**, jalankan `supabase/migrations/0001_init.sql` lalu `supabase/migrations/0002_wapresma_role.sql`.
   - Semua objek berprefix `medinfo_`: `medinfo_profiles`, `medinfo_projects`, `medinfo_project_tasks`, `medinfo_project_updates`, `medinfo_important_days`, `medinfo_content_assignments`, `medinfo_birthday_tasks`, `medinfo_drive_links`, `medinfo_reminder_settings`, `medinfo_reminder_logs`, beserta fungsi/trigger/policy/index-nya.
   - `0002_wapresma_role.sql` menambahkan role `WAPRESMA` dan menyetarakannya dengan Presma/Kadep sebagai admin.
   - Trigger `on_auth_user_created_medinfo` di `auth.users` **hanya** membuat profil untuk user dengan metadata `"medinfo_user": true`, sehingga akun portofolio tidak ikut terdaftar di Medinfo. (Tidak mengubah tabel milik portofolio.)
3. Pastikan provider Email aktif di **Authentication → Providers**. Sebaiknya matikan pendaftaran publik (**Authentication → Sign In / Providers → Allow new users to sign up** nonaktif) agar akun hanya dibuat admin.
4. **Akun admin pertama (bootstrap):** buat user lewat **Authentication → Users → Add user** (email + password, auto-confirm), lalu jalankan di SQL Editor:
   ```sql
   insert into public.medinfo_profiles (id, name, email, role, is_active)
   select id, 'Nama Admin', lower(email), 'PRESMA', true
   from auth.users
   where email = 'email-kamu@example.com'
   on conflict (id) do update set role = 'PRESMA', is_active = true;
   ```
   Anggota berikutnya (Presma, Wapresma, Kadep, Anggota Medinfo) didaftarkan lewat halaman **Anggota** (tombol "Buat akun") atau impor CSV di halaman **Ulang Tahun** — keduanya lewat endpoint admin yang otomatis menandai metadata `medinfo_user`.
5. Ambil kunci di **Project Settings → API**:
   - `VITE_SUPABASE_URL` = Project URL
   - `VITE_SUPABASE_ANON_KEY` = anon public key
   - `SUPABASE_URL` = Project URL
   - `SUPABASE_SERVICE_ROLE_KEY` = service_role key (RAHASIA, hanya server)

## Environment Variables

| Variabel | Dipakai di | Keterangan |
|---|---|---|
| `VITE_SUPABASE_URL` | Frontend | URL project Supabase |
| `VITE_SUPABASE_ANON_KEY` | Frontend | Anon key (aman diekspos) |
| `SUPABASE_URL` | API server | URL project Supabase |
| `SUPABASE_SERVICE_ROLE_KEY` | API server | Service role key (rahasia) |
| `FONNTE_TOKEN` | API server | Token perangkat Fonnte pengirim |
| `CRON_SECRET` | API server | Secret bebas (acak panjang) untuk mengamankan endpoint cron |
| `APP_URL` | API server | Domain publik aplikasi, mis. `https://medinfo.byamruu.my.id` untuk tautan di pesan WA |

## Fitur & Aturan

### Role
- `PRESMA`, `WAPRESMA`, dan `KADEP`: setara (admin) — kelola anggota/akun, proker, tugas, hari besar, ulang tahun, drive link, pengaturan reminder, lihat semua data.
- `ANGGOTA` (Anggota Medinfo): lihat semua data; update status/catatan tugas miliknya; update status/tautan tugas konten & ulang tahun miliknya; tambah drive link dan kelola miliknya sendiri.
- Aturan ditegakkan di tiga lapis: service, RLS, dan guard trigger database.

### Anggota / Akun Medinfo
- Halaman **Anggota** (khusus admin) dipakai untuk mendaftarkan semua orang yang masuk Medinfo (Presiden Mahasiswa, Wakil Presiden Mahasiswa, Kepala Departemen, Anggota Medinfo) lewat form **"+ Tambah akun"** (nama, email, No WA, tanggal lahir, role, kata sandi awal) dan mengubah data/role/status aktif.
- Endpoint: `POST /api/members/create` dengan body `{ name, email, password, role, phone_wa?, birth_date? }` dan header `Authorization: Bearer <access_token admin>`; fungsi frontend: `createMemberAccount(payload)` di `src/lib/services/profiles.ts`.
- Halaman **Ulang Tahun** memuat fitur **impor CSV/Excel** untuk menambahkan akun + data ulang tahun sekaligus.
- Halaman **Hari Besar** kini hanya berisi daftar hari besar + tambah/hapus. Data penugasan konten (`medinfo_content_assignments`), service, dan aturan reminder `CONTENT` tetap disimpan untuk pengembangan berikutnya.

### Impor Anggota dari CSV/Excel (di halaman Ulang Tahun)
1. Ekspor spreadsheet ke CSV (pemisah koma atau titik koma; UTF-8).
2. Kolom yang dikenali (tidak peka huruf besar/kecil): `nama`, `email` (wajib); `no_wa`, `tanggal_lahir`, `role` (opsional).
   - Alias didukung: `no wa`, `whatsapp`, `no_hp`; `tgl_lahir`; `jabatan`/`peran`.
   - Tanggal lahir: `YYYY-MM-DD`, `DD/MM/YYYY`, `DD-MM-YYYY`, `DD.MM.YYYY`.
   - Role: `Presma`, `Wapresma`, `Kadep`, `Anggota` (default `Anggota`).
3. Panggil `POST /api/members/import` dengan header `Authorization: Bearer <access_token admin>` dan body `{ "csv": "...", "defaultPassword": "opsional-min-8-karakter" }`.
   - Akun dibuat via Supabase Admin API (`email_confirm: true`), profilnya dilengkapi otomatis.
   - Respons berisi `credentials` (email + kata sandi sementara) untuk dibagikan ke anggota dan `failures` per baris.
   - Fungsi frontend: `importMembersCsv(csv, defaultPassword)` di `src/lib/services/profiles.ts`.

### Reminder WhatsApp (Fonnte) — dikerjakan paling akhir
- Engine, endpoint cron, dan test sudah tersedia. **Cron belum diaktifkan di `vercel.json`**; akan diaktifkan dan diuji nyata pada tahap integrasi Fonnte paling akhir.
- Jenis & jadwal default (H- = hari sebelum tenggat):
  - `PROJECT_DEADLINE`: H-3, H-1, H-0 → ke pemilik proker (status bukan Selesai/Dibatalkan).
  - `TASK_DEADLINE`: H-3, H-1, H-0 → ke assignee tugas (status bukan Selesai).
  - `CONTENT`: H-3, H-1 → ke penanggung jawab konten, acuan `design_deadline` (fallback `post_date`), lewati yang sudah Terposting.
  - `BIRTHDAY`: H-1, H-0 → ke penanggung jawab tugas ulang tahun (status bukan Selesai).
- Penerima harus aktif dan memiliki nomor WA valid; jika tidak, reminder dilewati.
- Cron Vercel memanggil `/api/cron/reminders` harian pukul 01:00 UTC (08:00 WIB) dengan header `Authorization: Bearer <CRON_SECRET>`.
- Idempotent: kunci unik `(event_type, target_id, recipient_id, scheduled_for)`; yang sudah `TERKIRIM` dilewati, yang `GAGAL` dicoba ulang pada eksekusi berikutnya.
- Uji coba tanpa mengirim: `GET /api/cron/reminders?dryRun=1` dengan header cron secret.
- Catatan free tier Vercel Hobby: cron harian dapat berjalan dalam jendela sekitar satu jam dari jadwal. Kolom `send_time` pada pengaturan reminder disiapkan untuk kustomisasi bila cron dijalankan lebih sering.

## Deploy (GitHub + Vercel)

1. Push repo ke `https://github.com/by-amruu/website-departemen-medinfo` (branch `main`).
2. Di Vercel: **Add New Project** → impor repo → framework Vite terdeteksi.
3. Isi Environment Variables di atas (Production & Preview). Saat tahap fitur inti, `FONNTE_TOKEN`/`CRON_SECRET` belum wajib.
4. Setelah deploy pertama, salin domain `*.vercel.app` ke `APP_URL` (opsional) lalu redeploy.
5. Tahap akhir (integrasi Fonnte): isi `FONNTE_TOKEN` + `CRON_SECRET`, aktifkan kembali blok `crons` di `vercel.json`, uji `?dryRun=1`, lalu uji kirim nyata.

### Custom Domain (URL profesional)
URL deployment otomatis Vercel berbentuk `<project>-<hash>-<username>-projects.vercel.app`. Aplikasi ini memakai subdomain **`medinfo.byamruu.my.id`** (domain `byamruu.my.id` dikelola di Rumahweb, root domain dipakai situs lain):
1. Vercel → Project → **Settings → Domains → Add**, masukkan `medinfo.byamruu.my.id`.
2. Di Rumahweb (Member Area → Domain → `byamruu.my.id` → DNS Management), tambahkan record **CNAME**: Host/Name `medinfo`, Value `cname.vercel-dns.com` (atau nilai yang ditampilkan Vercel), TTL default. SSL diterbitkan otomatis oleh Vercel setelah DNS terverifikasi.
3. Setelah domain aktif, isi `APP_URL=https://medinfo.byamruu.my.id` di Environment Variables Vercel (Production) lalu redeploy. URL `*.vercel.app` lama otomatis dialihkan ke custom domain utama.

## Skill UI (`.opencode/skills/`)
Skill panduan desain dari GitHub untuk membantu mempercantik UI (dibaca otomatis oleh OpenCode):
- `frontend-design` — [anthropics/skills](https://github.com/anthropics/skills/tree/main/skills/frontend-design)
- `ui-ux-pro-max` — [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) (butuh Python 3 untuk `scripts/search.py`)
- `design-taste-frontend` — [leonxlnx/taste-skill](https://github.com/leonxlnx/taste-skill) (folder `assets/` tidak disertakan karena terlalu besar)

Cara pakai: panggil lewat tool `skill` atau mention `@frontend-design` / `@ui-ux-pro-max` / `@design-taste-frontend` saat meminta perubahan UI. Tailwind dikonfigurasi (`@source not "../.opencode"` di `src/style.css`) agar file skill tidak ikut dipindai saat build.

## Keamanan

- Semua secret server (`SUPABASE_SERVICE_ROLE_KEY`, `FONNTE_TOKEN`, `CRON_SECRET`) hanya di environment Vercel, tidak pernah diberi prefix `VITE_`.
- Endpoint impor memverifikasi JWT Supabase + role admin aktif; endpoint cron memverifikasi secret dengan perbandingan constant-time.
- Isolasi di Supabase bersama: objek berprefix `medinfo_`, trigger auth hanya aktif untuk metadata `medinfo_user`, RLS menolak user tanpa profil Medinfo.
- `.env` tidak di-commit (`.gitignore`).
