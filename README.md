# Website Departemen Media dan Informasi

Website internal Departemen Media dan Informasi (Medinfo) BEM Kebumen, kanggo nyimpen lan ngurus catetan pengurus nang siji panggon:
- proker BEM & Medinfo, tugase, lan ngendi progrese tekan,
- hari besar nasional/internasional (bisa ditambah/dihapus),
- data kanca-kanca BEM kanggo ngelingna ultah lan nyiapna desain ucapan (jeneng lengkap, tanggal + wulan lahir, jabatan),
- tautan dokumentasi Google Drive,
- pengingat nang Dashboard (tenggate proker/tugas, ultah anggota BEM) + hari besar sing paling cedhak (urut H-0, H-1, …).

Bahasa nang website-e sengaja ditulis santai kaya wong ngobrol bae, ana sentuhan ngapak Kebumen-e secuil — ben ora kaku, tapi tetep gampang dingerteni.

**Repo:** https://github.com/by-amruu/website-departemen-medinfo
**Database:** memakai project Supabase yang sama dengan project portofolio. Semua objek database diberi prefix `medinfo_` (tabel, fungsi, trigger, index, policy) agar tidak bentrok.

## Status Implementasi

| Fase | Cakupan | Status |
|---|---|---|
| 0 | Scaffold Vue 3 + Vite + TypeScript + Tailwind, konfigurasi Vercel | ✅ |
| 1 | Skema database `medinfo_*` + RLS + guard trigger, auth Supabase, peran admin (akun login dikelola lewat script `admin:create`) | ✅ |
| 2 | Layanan proker, tugas, riwayat update, aturan transisi status | ✅ |
| 3 | Layanan hari besar & katalog Anggota BEM (urutan otomatis dari ulang tahun terdekat) | ✅ |
| 4 | Layanan tautan dokumentasi Google Drive (validasi URL Drive) | ✅ |
| 5 | Notifikasi Dashboard (ikon bulat + jumlah notif) + toast global untuk semua feedback aksi | ✅ |
| 6 | UI semua modul (login, dashboard, proker, hari besar, ulang tahun, dokumentasi, anggota BEM, profil) dengan gaya **Swiss editorial — BEM Navy** | ✅ |
| 7 | Uji end-to-end dengan Supabase nyata + deploy Vercel (+ custom domain) | ⏳ |

Tidak ada integrasi WhatsApp (Fonnte), cron, impor CSV, atau kelola akun lewat UI. Semua objek di atas tersedia sebagai service di `src/lib/services/`, domain logic murni di `src/lib/domain/`, dan halaman Vue di `src/views/`. Skill desain UI tersimpan di `.opencode/skills/`.

## Tech Stack

- **Frontend:** Vue 3, Vite, TypeScript, Tailwind CSS v4, Pinia, Vue Router
- **Database & Auth:** Supabase (Postgres + Supabase Auth + RLS)
- **Hosting:** Vercel (free tier) dengan repo di GitHub — hanya frontend statis, tanpa Vercel Functions

## Gerak & Interaksi (GSAP)
Semua animasi memakai **GSAP 3** (`src/lib/motion.ts`) dan otomatis nonaktif bila pengguna memilih *prefers-reduced-motion*. Efeknya dibuat halus dan tidak menutupi keterbacaan informasi:
- **Perpindahan halaman:** konten keluar cepat, lalu blok bertanda `data-reveal` masuk bertahap (fade + geser naik); blok yang menunggu data memakai `data-appear`; baris tabel/daftar muncul bergantian (`useRowReveal`).
- **Hover & tekan:** baris `[data-row]` bergeser halus dengan latar biru dongker sangat tipis; tombol `.btn` mengecil saat ditekan lalu memantul lembut; nomor menu di rail bergeser saat hover; logo BEM sedikit miring & membesar.
- **Dashboard:** angka metrik menghitung naik, lonceng bergetar sekali saat ada notifikasi, badge membesar muncul, panel notifikasi terbuka dengan stagger item.
- **Login:** judul besar muncul per baris (mask reveal), metadata & field form bertahap, dan judul bereaksi halus mengikuti gerak kursor (parallax ringan).
- **Detail proker:** bar progres tumbuh dari nilai sebelumnya ke progres terbaru.
- **Pop-up formulir:** latar gelap fade, panel muncul dengan scale + geser, isi formulir menyusul halus; keluar dengan animasi cepat.

## Arah Visual — Swiss Editorial (BEM Navy)

- **Prinsip:** grid asimetris, tipografi sebagai hierarki, hairline sebagai pemisah, tanpa kartu membulat/bayangan. Kanvas kertas (`#F5F4F0`), tinta (`#141414`), satu aksen **biru dongker BEM** (`#1B365D`), dan merah (`#C62828`) hanya untuk hal fungsional (H-0/terlambat, error, tombol hapus).
- **Tipografi:** *Inter* untuk judul & isi, *IBM Plex Mono* untuk tanggal, angka, kode status, dan label metadata (dimuat via Google Fonts di `index.html`). Token warna/font/komponen ada di `src/style.css` (`@theme` + kelas `.input`, `.btn*`, `.data-table`, `.ledger`, `.eyebrow`, `.mark`, `.link`).
- **Logo:** `public/logo-bem.png` — hasil crop 1:1 (760×760) dari `logo-bem-ori.png` (emblem saja, tanpa teks), dipakai di masthead rail, header mobile, halaman login, dan favicon; latar putihnya menyatu dengan kertas lewat `mix-blend-multiply`.
- **Navigasi:** rail kiri tetap di desktop (masthead `MEDINFO` + menu berindeks, aktif ditandai garis & warna dongker, profil + tombol Keluar di kaki rail); di mobile menjadi header dengan nav horizontal yang bisa digeser. Tombol Keluar meminta konfirmasi lewat pop-up tengah.
- **Komponen khas:** halaman login split editorial; Dashboard dengan strip metrik angka besar + grid 7/5 + lonceng notifikasi bersudut tajam; halaman Ulang Tahun berupa daftar indeks `ke-N` dengan numeral besar; semua tabel memakai `.data-table` (garis atas tinta, baris hairline); status memakai kotak penanda kecil (`.mark`), bukan pill warna-warni; formulir tambah/edit berada di pop-up tengah (`AppDialog`) sehingga halaman tidak ramai.
- **Gerak:** animasi & interaksi GSAP dijelaskan di bagian **Gerak & Interaksi (GSAP)** di atas.
- **Referensi:** Josef Müller-Brockmann (*Grid Systems in Graphic Design*), Emil Ruder (*Typography*), Armin Hofmann; eksplorasi web di swissted.com, swissdesignawards.com, swisstypefaces.com.

## Struktur Direktori

```
scripts/
  create-admin.mjs          # npm run admin:create (bootstrap/promosi akun admin via service role)
supabase/migrations/
  0001_init.sql                       # skema awal (prefix medinfo_) + RLS + guard trigger
  0002_wapresma_role.sql              # tambah role WAPRESMA (admin)
  0003_bem_members_and_cleanup.sql    # katalog medinfo_bem_members + hapus tabel reminder WA/tugas ultah lama
  0004_manual_project_task_people.sql # PIC proker & penanggung jawab tugas jadi teks manual (owner_name/assignee_name)
src/
  components/ToastHost.vue  # host toast global (sukses/gagal/konfirmasi)
  lib/
    toast.ts                # toastSuccess, toastError, toastInfo, toastConfirm
    ui.ts                   # errorMessage
    types.ts, labels.ts     # tipe & label (Role, BemPosition, dll.)
    supabase.ts             # klien Supabase (anon key)
    domain/                 # logika murni + unit test (tanpa Supabase)
      dates.ts              # utilitas tanggal WIB, tanggal+bulan lahir (29 Feb), nextBirthday
      bemBirthdays.ts       # urutan otomatis ulang tahun BEM berdasarkan kedekatan dari hari ini
      importantDays.ts      # urutan hari besar berdasarkan kejadian terdekat (H-0 paling urgen)
      dashboardNotifications.ts # notifikasi Dashboard (H-3/H-1/H-0, H-1/H-0 ultah)
      permissions.ts        # matriks izin (Presma/Wapresma/Kadep = admin)
      workflow.ts           # transisi status proker/tugas/konten
      assignments.ts        # perencanaan penugasan konten tahunan
      validation.ts         # validasi URL Drive & URL umum
    services/               # akses data Supabase
      profiles.ts, projects.ts, importantDays.ts,
      bemMembers.ts, driveLinks.ts
  stores/auth.ts            # sesi & profil pengguna (Pinia)
  views/                    # halaman Vue
.opencode/skills/           # skill desain UI: frontend-design, ui-ux-pro-max, design-taste-frontend
tests/                      # unit test (Vitest)
vercel.json                 # build + rewrite SPA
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
2. Buka **SQL Editor**, jalankan berurutan:
   - `supabase/migrations/0001_init.sql`
   - `supabase/migrations/0002_wapresma_role.sql`
   - `supabase/migrations/0003_bem_members_and_cleanup.sql`
   - `supabase/migrations/0004_manual_project_task_people.sql`
   - `supabase/migrations/0005_bem_positions.sql`
   - Semua objek berprefix `medinfo_`: `medinfo_profiles`, `medinfo_projects`, `medinfo_project_tasks`, `medinfo_project_updates`, `medinfo_important_days`, `medinfo_content_assignments`, `medinfo_drive_links`, `medinfo_bem_members`, beserta fungsi/trigger/policy/index-nya.
   - `0002_wapresma_role.sql` menambahkan role `WAPRESMA` dan menyetarakannya dengan Presma/Kadep sebagai admin.
   - `0003_bem_members_and_cleanup.sql` membuat katalog Anggota BEM dan menghapus tabel lama `medinfo_birthday_tasks`, `medinfo_reminder_logs`, `medinfo_reminder_settings`.
   - `0004_manual_project_task_people.sql` mengganti `owner_id` proker → `owner_name` dan `assignee_id` tugas → `assignee_name` (teks nama bebas, data lama di-backfill dari profil; update tugas kini khusus admin).
   - `0005_bem_positions.sql` memperbarui pilihan jabatan anggota BEM: menambah Bendahara Kabinet, Sekretaris Kabinet, Menteri Dalam Negeri, Menteri Luar Negeri, Menteri UKM, dan menghapus Anggota BEM. Data lama berjabatan `ANGGOTA` dikosongkan (`NULL`) agar bisa dipilih ulang lewat halaman Anggota BEM.
   - Trigger `on_auth_user_created_medinfo` di `auth.users` **hanya** membuat profil untuk user dengan metadata `"medinfo_user": true`, sehingga akun portofolio tidak ikut terdaftar di Medinfo.
3. Pastikan provider Email aktif di **Authentication → Providers**. Sebaiknya matikan pendaftaran publik (**Allow new users to sign up** nonaktif).
4. **Akun admin:** buat/promosikan admin lewat script lokal:
   ```bash
   npm run admin:create -- email@example.com "KataSandiKuat" "Nama Lengkap"
   ```
   Script membaca `SUPABASE_URL` dan `SUPABASE_SERVICE_ROLE_KEY` dari `.env`, membuat user (atau memakai yang sudah ada), lalu memberi role `PRESMA` dan `is_active = true`.
5. Ambil kunci di **Project Settings → API**:
   - `VITE_SUPABASE_URL` = Project URL
   - `VITE_SUPABASE_ANON_KEY` = anon public key

## Environment Variables

| Variabel | Dipakai di | Keterangan |
|---|---|---|
| `VITE_SUPABASE_URL` | Frontend | URL project Supabase |
| `VITE_SUPABASE_ANON_KEY` | Frontend | Anon key (aman diekspos) |
| `SUPABASE_URL` | Script lokal | URL project Supabase untuk `npm run admin:create` |
| `SUPABASE_SERVICE_ROLE_KEY` | Script lokal | Service role key (rahasia, jangan pernah pakai prefix `VITE_`) |

## Fitur & Aturan

### Role
- `PRESMA`, `WAPRESMA`, `KADEP`: setara (admin) — kelola proker, tugas, hari besar, data Anggota BEM, drive link, tandai desain ucapan, lihat semua data & semua notifikasi.
- `ANGGOTA` (Anggota Medinfo): lihat semua data; tambah drive link dan kelola miliknya sendiri. Edit tugas kini khusus admin karena penanggung jawab berupa nama bebas.
- Aturan ditegakkan di tiga lapis: service, RLS, dan guard trigger database.

### Proker & Tugas
- **Penanggung jawab (PIC) proker** dan **penanggung jawab tugas** diketik manual sebagai nama orang (tidak butuh akun login). Data lama otomatis dipindahkan dari nama profil lewat migrasi `0004`.
- Halaman **Dashboard** menampilkan strip metrik, deadline proker terdekat, ulang tahun terdekat, **tenggat hari besar terdekat**, notifikasi hari ini, dan ikon lonceng notifikasi. Blok tugas di Dashboard dihapus; pengelolaan tugas tetap ada di detail proker.
- **Tenggat hari besar terdekat** di Dashboard mengurutkan seluruh hari besar dari kejadian paling dekat (H-0 paling urgen, lalu H-1, H-2, …; 29 Feb jatuh 28 Feb di tahun non-kabisat) dan mengambil 6 terdekat. Tanggal yang sama diurutkan nama A–Z; H-0 ditandai warna alert.

### Anggota BEM (data ulang tahun & desain ucapan)
- Halaman **Anggota BEM** (menu admin) dipakai input manual satu per satu: **nama lengkap**, **tanggal** (1–31, 29 Feb didukung), **bulan**, dan **jabatan** (wajib dipilih): `Presiden Mahasiswa`, `Wakil Presiden Mahasiswa`, `Kepala Departemen`, `Bendahara Kabinet`, `Sekretaris Kabinet`, `Menteri Dalam Negeri`, `Menteri Luar Negeri`, `Menteri UKM`. Tidak ada email, kata sandi, nomor WA, maupun tahun lahir. Data lama tanpa jabatan (dari opsi "Anggota BEM" yang dihapus) ditampilkan "Jabatan belum diisi" dan bisa dipilih ulang saat edit.
- **Urutan ke-berapa dihitung otomatis** berdasarkan kedekatan ulang tahun dari hari ini di WIB: yang berulang tahun hari ini = Urutan ke-1, besok ke-2, dst. (berubah otomatis tiap hari; tanggal sama diurutkan nama A–Z).
- Halaman **Ulang Tahun** menampilkan seluruh anggota BEM berurutan (ke-1, ke-2, …), tanggal + bulan, hitung hari ("Hari ini!", "Besok", "N hari lagi"), dan tombol **Tandai desain selesai** / **Batalkan tanda** untuk tahun berjalan (disimpan di `design_done_year`, otomatis berlaku lagi tahun depan).

### Hari Besar
- Halaman **Hari Besar** berisi daftar hari besar terurut tanggal, tombol tambah yang membuka **pop-up formulir**, dan tombol hapus (khusus admin). Tabel & service `medinfo_content_assignments` tetap disimpan untuk pengembangan berikutnya (tidak memicu notifikasi).
- **Tenggat hari besar terdekat** ditampilkan di halaman **Dashboard** (lihat bagian Proker & Tugas), diurutkan berdasarkan kejadian terdekat (H-0, H-1, …).

### Formulir Pop-up (tambah data tanpa memenuhi halaman)
- Penambahan **proker**, **hari besar**, **anggota BEM** (data ulang tahun), dan **tautan dokumentasi** dilakukan lewat pop-up di tengah layar (`src/components/AppDialog.vue`) dengan latar gelap, gaya sama seperti konfirmasi toast: kertas, garis tinta, aksen atas biru dongker, tombol Batal/Simpan. Halaman jadi bersih dan informasi utama tetap terlihat.
- Edit **anggota BEM** dan **tautan dokumentasi** juga memakai pop-up yang sama; setelah simpan berhasil pop-up tertutup dan respon sukses muncul sebagai toast di pojok kanan bawah. Batal, klik latar, atau tombol `Esc` menutup pop-up tanpa menyimpan.
- Formulir tugas dan update progres tetap inline di halaman detail proker karena sifatnya berulang saat mengerjakan proker.

### Notifikasi Dashboard
- Tanpa WhatsApp/cron/log: notifikasi dihitung langsung dari data setiap halaman Dashboard dibuka.
- Aturan yang jatuh **tepat hari ini** (WIB):
  - Deadline proker: **H-3, H-1, H-0** (status bukan Selesai/Dibatalkan).
  - Deadline tugas: **H-3, H-1, H-0** (status bukan Selesai).
  - Ulang tahun anggota BEM: **H-1, H-0** (khusus admin, dilewati bila desain tahun ini sudah ditandai selesai).
- Semua pengguna aktif melihat notifikasi deadline proker/tugas; notifikasi ulang tahun anggota BEM khusus admin.
- Tampilan: tombol **ikon lonceng bersudut tegas** di kanan judul Dashboard dengan badge angka dongker + keterangan `N notifikasi`; klik membuka panel notifikasi bersudut tajam dengan tautan ke modul terkait.

### Toast (semua feedback aksi)
- Semua aksi tambah/simpan/hapus/selesai/login memberi feedback lewat toast (`src/components/ToastHost.vue`), bukan `alert`/`confirm` browser.
- Aksi hapus dan **logout** memunculkan **pop-up konfirmasi di tengah layar** (kertas, garis tinta; hapus memakai aksen merah dengan tombol "Ya, hapus", logout memakai aksen dongker dengan tombol "Ya, keluar"); keduanya punya tombol "Batal".
- **Berhasil login** menampilkan pop-up sukses di tengah layar ("Selamat datang, …") yang bisa ditutup dengan tombol "Oke" atau hilang otomatis.
- Respon aksi lain (sukses/gagal/info) muncul di **pojok kanan bawah** sebagai toast bergaris kiri dongker/merah dan hilang otomatis.

## Deploy (GitHub + Vercel)

1. Push repo ke `https://github.com/by-amruu/website-departemen-medinfo` (branch `main`).
2. Di Vercel: **Add New Project** → impor repo → framework Vite terdeteksi.
3. Isi Environment Variables `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` (Production & Preview).
4. Redeploy setiap ada push ke `main`.

### Custom Domain (URL profesional)
Aplikasi ini memakai subdomain **`medinfo.byamruu.my.id`** (domain `byamruu.my.id` dikelola di Rumahweb, root domain dipakai situs lain):
1. Vercel → Project → **Settings → Domains → Add**, masukkan `medinfo.byamruu.my.id`.
2. Di Rumahweb (Member Area → Domain → `byamruu.my.id` → DNS Management), tambahkan record **CNAME**: Host/Name `medinfo`, Value `cname.vercel-dns.com` (atau nilai yang ditampilkan Vercel), TTL default. SSL diterbitkan otomatis oleh Vercel setelah DNS terverifikasi.

## Skill UI (`.opencode/skills/`)
Skill panduan desain dari GitHub untuk membantu mempercantik UI (dibaca otomatis oleh OpenCode):
- `frontend-design` — [anthropics/skills](https://github.com/anthropics/skills/tree/main/skills/frontend-design)
- `ui-ux-pro-max` — [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) (butuh Python 3 untuk `scripts/search.py`)
- `design-taste-frontend` — [leonxlnx/taste-skill](https://github.com/leonxlnx/taste-skill) (folder `assets/` tidak disertakan karena terlalu besar)

Cara pakai: panggil lewat tool `skill` atau mention `@frontend-design` / `@ui-ux-pro-max` / `@design-taste-frontend` saat meminta perubahan UI. Tailwind dikonfigurasi (`@source not "../.opencode"` di `src/style.css`) agar file skill tidak ikut dipindai saat build.

## Keamanan

- Service role key hanya dipakai script lokal `admin:create`, tidak pernah masuk bundle frontend (tidak berprefix `VITE_`).
- Isolasi di Supabase bersama: objek berprefix `medinfo_`, trigger auth hanya aktif untuk metadata `medinfo_user`, RLS menolak user tanpa profil Medinfo.
- `.env` tidak di-commit (`.gitignore`).
