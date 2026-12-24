-- ============================================================================
-- 0003_bem_members_and_cleanup.sql
-- - Katalog Anggota BEM untuk ulang tahun & desain ucapan (tanpa akun login):
--   nama lengkap, tanggal + bulan lahir (tanpa tahun), jabatan.
-- - Urutan ke-berapa dihitung otomatis oleh aplikasi berdasarkan kedekatan
--   ulang tahun dari hari ini (bukan kolom tetap).
-- - Menghapus tabel reminder WhatsApp/cron & tugas ulang tahun lama.
-- Jalankan di SQL Editor Supabase setelah 0002_wapresma_role.sql.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1) Katalog Anggota BEM
-- ----------------------------------------------------------------------------
create table if not exists public.medinfo_bem_members (
  id uuid primary key default gen_random_uuid(),
  full_name text not null check (length(trim(full_name)) > 0),
  birth_month smallint not null check (birth_month between 1 and 12),
  birth_day smallint not null check (birth_day between 1 and 31),
  position text not null check (position in ('PRESMA', 'WAPRESMA', 'KADEP', 'ANGGOTA')),
  design_done_year integer check (design_done_year is null or design_done_year between 2000 and 2100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint medinfo_bem_members_valid_birthday check (
    birth_day <= case
      when birth_month = 2 then 29
      when birth_month in (4, 6, 9, 11) then 30
      else 31
    end
  )
);

create index if not exists medinfo_bem_members_birthday_idx
  on public.medinfo_bem_members(birth_month, birth_day);

drop trigger if exists medinfo_bem_members_set_updated_at on public.medinfo_bem_members;
create trigger medinfo_bem_members_set_updated_at
before update on public.medinfo_bem_members
for each row execute function public.medinfo_set_updated_at();

alter table public.medinfo_bem_members enable row level security;

drop policy if exists "medinfo_bem_members_select_active" on public.medinfo_bem_members;
create policy "medinfo_bem_members_select_active"
on public.medinfo_bem_members for select
to authenticated
using (public.medinfo_is_active_user());

drop policy if exists "medinfo_bem_members_insert_admin" on public.medinfo_bem_members;
create policy "medinfo_bem_members_insert_admin"
on public.medinfo_bem_members for insert
to authenticated
with check (public.medinfo_is_admin());

drop policy if exists "medinfo_bem_members_update_admin" on public.medinfo_bem_members;
create policy "medinfo_bem_members_update_admin"
on public.medinfo_bem_members for update
to authenticated
using (public.medinfo_is_admin())
with check (public.medinfo_is_admin());

drop policy if exists "medinfo_bem_members_delete_admin" on public.medinfo_bem_members;
create policy "medinfo_bem_members_delete_admin"
on public.medinfo_bem_members for delete
to authenticated
using (public.medinfo_is_admin());

-- ----------------------------------------------------------------------------
-- 2) Hapus tabel yang tidak dipakai lagi (reminder WA/cron & tugas ultah lama)
-- ----------------------------------------------------------------------------
drop table if exists public.medinfo_birthday_tasks;
drop table if exists public.medinfo_reminder_logs;
drop table if exists public.medinfo_reminder_settings;
