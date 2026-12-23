-- ============================================================================
-- 0002_wapresma_role.sql — Tambah role WAPRESMA (Wakil Presiden Mahasiswa)
-- Wapresma setara admin dengan Presma & Kadep.
-- Jalankan di SQL Editor Supabase setelah 0001_init.sql.
-- ============================================================================

-- 1) Perbarui check constraint role pada tabel profil.
alter table public.medinfo_profiles
  drop constraint if exists medinfo_profiles_role_check;

alter table public.medinfo_profiles
  add constraint medinfo_profiles_role_check
  check (role in ('PRESMA', 'WAPRESMA', 'KADEP', 'ANGGOTA'));

-- 2) Perbarui helper admin: Wapresma ikut dianggap admin.
--    Semua RLS policy dan guard trigger memanggil fungsi ini, sehingga hak admin
--    Wapresma otomatis berlaku ke seluruh modul.
create or replace function public.medinfo_is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.medinfo_profiles
    where id = auth.uid() and is_active = true and role in ('PRESMA', 'WAPRESMA', 'KADEP')
  );
$$;

revoke all on function public.medinfo_is_admin() from public;
grant execute on function public.medinfo_is_admin() to authenticated, service_role;

-- 3) Samakan pesan error guard profil (perilaku tidak berubah).
create or replace function public.medinfo_guard_profiles_update()
returns trigger
language plpgsql
as $$
begin
  if coalesce(auth.jwt() ->> 'role', '') = 'service_role'
     or current_user in ('postgres', 'supabase_admin') then
    return new;
  end if;
  if new.id is distinct from old.id
     or new.email is distinct from old.email
     or new.role is distinct from old.role
     or new.is_active is distinct from old.is_active
     or new.created_at is distinct from old.created_at then
    if not public.medinfo_is_admin() then
      raise exception 'Hanya Presma/Wapresma/Kadep yang dapat mengubah role, status aktif, atau email';
    end if;
  end if;
  return new;
end;
$$;
