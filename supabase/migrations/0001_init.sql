-- ============================================================================
-- 0001_init.sql — Skema awal Website Departemen Media dan Informasi
-- Berisi: tabel, helper role, RLS, guard trigger, dan seed pengaturan reminder.
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- Utility trigger: updated_at otomatis
-- ----------------------------------------------------------------------------
create or replace function public.medinfo_set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- Tabel: medinfo_profiles
-- ----------------------------------------------------------------------------
create table public.medinfo_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  email text not null unique,
  phone_wa text check (phone_wa is null or phone_wa ~ '^628[0-9]{7,12}$'),
  birth_date date,
  role text not null default 'ANGGOTA' check (role in ('PRESMA', 'KADEP', 'ANGGOTA')),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- Tabel: medinfo_projects (program kerja)
-- ----------------------------------------------------------------------------
create table public.medinfo_projects (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) > 0),
  description text,
  type text not null check (type in ('BEM', 'MEDINFO')),
  status text not null default 'PERENCANAAN'
    check (status in ('PERENCANAAN', 'BERJALAN', 'REVIEW', 'SELESAI', 'DITUNDA', 'DIBATALKAN')),
  priority text not null default 'SEDANG' check (priority in ('RENDAH', 'SEDANG', 'TINGGI')),
  start_date date,
  end_date date,
  owner_id uuid references public.medinfo_profiles(id) on delete set null,
  progress integer not null default 0 check (progress between 0 and 100),
  created_by uuid references public.medinfo_profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (start_date is null or end_date is null or end_date >= start_date)
);

create index medinfo_projects_status_idx on public.medinfo_projects(status);
create index medinfo_projects_type_idx on public.medinfo_projects(type);
create index medinfo_projects_end_date_idx on public.medinfo_projects(end_date);

create trigger medinfo_projects_set_updated_at
before update on public.medinfo_projects
for each row execute function public.medinfo_set_updated_at();

-- ----------------------------------------------------------------------------
-- Tabel: medinfo_project_tasks
-- ----------------------------------------------------------------------------
create table public.medinfo_project_tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.medinfo_projects(id) on delete cascade,
  title text not null check (length(trim(title)) > 0),
  assignee_id uuid references public.medinfo_profiles(id) on delete set null,
  due_date date,
  status text not null default 'TODO' check (status in ('TODO', 'DIKERJAKAN', 'SELESAI')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index medinfo_project_tasks_project_idx on public.medinfo_project_tasks(project_id);
create index medinfo_project_tasks_assignee_idx on public.medinfo_project_tasks(assignee_id);
create index medinfo_project_tasks_due_date_idx on public.medinfo_project_tasks(due_date);

create trigger medinfo_project_tasks_set_updated_at
before update on public.medinfo_project_tasks
for each row execute function public.medinfo_set_updated_at();

-- ----------------------------------------------------------------------------
-- Tabel: medinfo_project_updates (riwayat progres)
-- ----------------------------------------------------------------------------
create table public.medinfo_project_updates (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.medinfo_projects(id) on delete cascade,
  user_id uuid not null references public.medinfo_profiles(id) on delete cascade,
  content text not null check (length(trim(content)) > 0),
  progress_snapshot integer check (progress_snapshot between 0 and 100),
  created_at timestamptz not null default now()
);

create index medinfo_project_updates_project_idx on public.medinfo_project_updates(project_id);

-- Sinkronkan progress proyek ketika ada update dengan progress_snapshot.
create or replace function public.medinfo_sync_project_progress()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.progress_snapshot is not null then
    update public.medinfo_projects
       set progress = new.progress_snapshot
     where id = new.project_id;
  end if;
  return new;
end;
$$;

create trigger medinfo_project_updates_sync_progress
after insert on public.medinfo_project_updates
for each row execute function public.medinfo_sync_project_progress();

-- ----------------------------------------------------------------------------
-- Tabel: medinfo_important_days (hari besar)
-- ----------------------------------------------------------------------------
create table public.medinfo_important_days (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  month smallint not null check (month between 1 and 12),
  day smallint not null check (day between 1 and 31),
  category text not null check (category in ('NASIONAL', 'INTERNASIONAL')),
  is_recurring boolean not null default true,
  description text,
  created_at timestamptz not null default now(),
  unique (name, month, day)
);

create index medinfo_important_days_month_idx on public.medinfo_important_days(month, day);

-- ----------------------------------------------------------------------------
-- Tabel: medinfo_content_assignments (penugasan konten hari besar per tahun)
-- ----------------------------------------------------------------------------
create table public.medinfo_content_assignments (
  id uuid primary key default gen_random_uuid(),
  important_day_id uuid not null references public.medinfo_important_days(id) on delete cascade,
  year integer not null check (year between 2000 and 2100),
  assignee_id uuid references public.medinfo_profiles(id) on delete set null,
  design_deadline date,
  post_date date,
  status text not null default 'BELUM_DITUGASKAN'
    check (status in ('BELUM_DITUGASKAN', 'DITUGASKAN', 'PROSES_DESAIN', 'REVIEW', 'SIAP_POSTING', 'TERPOSTING')),
  asset_link text,
  ig_link text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (important_day_id, year)
);

create index medinfo_content_assignments_year_idx on public.medinfo_content_assignments(year);
create index medinfo_content_assignments_assignee_idx on public.medinfo_content_assignments(assignee_id);

create trigger medinfo_content_assignments_set_updated_at
before update on public.medinfo_content_assignments
for each row execute function public.medinfo_set_updated_at();

-- ----------------------------------------------------------------------------
-- Tabel: medinfo_birthday_tasks (penugasan ucapan ulang tahun per tahun)
-- ----------------------------------------------------------------------------
create table public.medinfo_birthday_tasks (
  id uuid primary key default gen_random_uuid(),
  birthday_user_id uuid not null references public.medinfo_profiles(id) on delete cascade,
  year integer not null check (year between 2000 and 2100),
  assignee_id uuid references public.medinfo_profiles(id) on delete set null,
  status text not null default 'DITUGASKAN' check (status in ('DITUGASKAN', 'PROSES', 'SELESAI')),
  asset_link text,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (birthday_user_id, year)
);

create index medinfo_birthday_tasks_year_idx on public.medinfo_birthday_tasks(year);
create index medinfo_birthday_tasks_assignee_idx on public.medinfo_birthday_tasks(assignee_id);

create trigger medinfo_birthday_tasks_set_updated_at
before update on public.medinfo_birthday_tasks
for each row execute function public.medinfo_set_updated_at();

-- ----------------------------------------------------------------------------
-- Tabel: medinfo_drive_links (dokumentasi Google Drive)
-- ----------------------------------------------------------------------------
create table public.medinfo_drive_links (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) > 0),
  url text not null check (url ~ '^https://'),
  category text not null default 'UMUM' check (length(trim(category)) > 0),
  project_id uuid references public.medinfo_projects(id) on delete set null,
  description text,
  created_by uuid references public.medinfo_profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create index medinfo_drive_links_category_idx on public.medinfo_drive_links(category);
create index medinfo_drive_links_project_idx on public.medinfo_drive_links(project_id);

-- ----------------------------------------------------------------------------
-- Tabel: medinfo_reminder_settings
-- ----------------------------------------------------------------------------
create table public.medinfo_reminder_settings (
  id uuid primary key default gen_random_uuid(),
  event_type text not null
    check (event_type in ('PROJECT_DEADLINE', 'TASK_DEADLINE', 'CONTENT', 'BIRTHDAY')),
  days_before integer not null check (days_before between 0 and 30),
  enabled boolean not null default true,
  send_time time not null default '08:00',
  unique (event_type, days_before)
);

-- ----------------------------------------------------------------------------
-- Tabel: medinfo_reminder_logs (idempotensi + audit pengiriman)
-- ----------------------------------------------------------------------------
create table public.medinfo_reminder_logs (
  id uuid primary key default gen_random_uuid(),
  event_type text not null
    check (event_type in ('PROJECT_DEADLINE', 'TASK_DEADLINE', 'CONTENT', 'BIRTHDAY')),
  target_id uuid not null,
  recipient_id uuid not null references public.medinfo_profiles(id) on delete cascade,
  scheduled_for date not null,
  sent_at timestamptz,
  status text not null default 'GAGAL' check (status in ('TERKIRIM', 'GAGAL')),
  provider_response text,
  created_at timestamptz not null default now(),
  unique (event_type, target_id, recipient_id, scheduled_for)
);

create index medinfo_reminder_logs_scheduled_idx on public.medinfo_reminder_logs(scheduled_for);

-- ============================================================================
-- Helper role (dipakai di RLS & guard trigger)
-- ============================================================================

create or replace function public.medinfo_current_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.medinfo_profiles where id = auth.uid() and is_active = true;
$$;

create or replace function public.medinfo_is_active_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.medinfo_profiles
    where id = auth.uid() and is_active = true
  );
$$;

-- Presma dan Kadep setara.
create or replace function public.medinfo_is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.medinfo_profiles
    where id = auth.uid() and is_active = true and role in ('PRESMA', 'KADEP')
  );
$$;

revoke all on function public.medinfo_current_role() from public;
revoke all on function public.medinfo_is_active_user() from public;
revoke all on function public.medinfo_is_admin() from public;
grant execute on function public.medinfo_current_role() to authenticated, service_role;
grant execute on function public.medinfo_is_active_user() to authenticated, service_role;
grant execute on function public.medinfo_is_admin() to authenticated, service_role;

-- ============================================================================
-- Trigger: pembuatan profil otomatis saat user auth dibuat.
-- PENTING (Supabase dipakai bersama project lain):
--   trigger HANYA membuat profil bila metadata user berisi "medinfo_user": true,
--   sehingga user project lain di auth.users yang sama tidak ikut terdaftar.
-- Role SELALU default ANGGOTA (tidak percaya metadata user); promosi lewat admin.
-- ============================================================================
create or replace function public.medinfo_handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(new.raw_user_meta_data ->> 'medinfo_user', 'false') <> 'true' then
    return new;
  end if;

  insert into public.medinfo_profiles (id, name, email, role, is_active)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'name'), ''), split_part(new.email, '@', 1)),
    lower(new.email),
    'ANGGOTA',
    true
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created_medinfo on auth.users;
create trigger on_auth_user_created_medinfo
after insert on auth.users
for each row execute function public.medinfo_handle_new_user();

-- ============================================================================
-- Guard trigger: membatasi kolom yang boleh diubah non-admin
-- ============================================================================

-- medinfo_profiles: non-admin hanya boleh ubah name, phone_wa, birth_date milik sendiri.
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
      raise exception 'Hanya Presma/Kadep yang dapat mengubah role, status aktif, atau email';
    end if;
  end if;
  return new;
end;
$$;

create trigger medinfo_profiles_guard_update
before update on public.medinfo_profiles
for each row execute function public.medinfo_guard_profiles_update();

-- medinfo_project_tasks: non-admin hanya boleh ubah status & notes pada tugas miliknya.
create or replace function public.medinfo_guard_project_tasks_update()
returns trigger
language plpgsql
as $$
begin
  if coalesce(auth.jwt() ->> 'role', '') = 'service_role'
     or current_user in ('postgres', 'supabase_admin') then
    return new;
  end if;
  if public.medinfo_is_admin() then
    return new;
  end if;
  if old.assignee_id is null or old.assignee_id <> auth.uid() then
    raise exception 'Anda tidak berhak mengubah tugas ini';
  end if;
  if new.id is distinct from old.id
     or new.project_id is distinct from old.project_id
     or new.title is distinct from old.title
     or new.assignee_id is distinct from old.assignee_id
     or new.due_date is distinct from old.due_date
     or new.created_at is distinct from old.created_at then
    raise exception 'Anggota hanya dapat mengubah status dan catatan tugas';
  end if;
  return new;
end;
$$;

create trigger medinfo_project_tasks_guard_update
before update on public.medinfo_project_tasks
for each row execute function public.medinfo_guard_project_tasks_update();

-- medinfo_content_assignments: non-admin (assignee) hanya boleh ubah status, asset_link, ig_link, notes.
create or replace function public.medinfo_guard_content_assignments_update()
returns trigger
language plpgsql
as $$
begin
  if coalesce(auth.jwt() ->> 'role', '') = 'service_role'
     or current_user in ('postgres', 'supabase_admin') then
    return new;
  end if;
  if public.medinfo_is_admin() then
    return new;
  end if;
  if old.assignee_id is null or old.assignee_id <> auth.uid() then
    raise exception 'Anda tidak berhak mengubah penugasan konten ini';
  end if;
  if new.id is distinct from old.id
     or new.important_day_id is distinct from old.important_day_id
     or new.year is distinct from old.year
     or new.assignee_id is distinct from old.assignee_id
     or new.design_deadline is distinct from old.design_deadline
     or new.post_date is distinct from old.post_date
     or new.created_at is distinct from old.created_at then
    raise exception 'Anggota hanya dapat mengubah status, tautan aset, tautan IG, dan catatan';
  end if;
  return new;
end;
$$;

create trigger medinfo_content_assignments_guard_update
before update on public.medinfo_content_assignments
for each row execute function public.medinfo_guard_content_assignments_update();

-- medinfo_birthday_tasks: non-admin (assignee) hanya boleh ubah status, asset_link, notes.
create or replace function public.medinfo_guard_birthday_tasks_update()
returns trigger
language plpgsql
as $$
begin
  if coalesce(auth.jwt() ->> 'role', '') = 'service_role'
     or current_user in ('postgres', 'supabase_admin') then
    return new;
  end if;
  if public.medinfo_is_admin() then
    return new;
  end if;
  if old.assignee_id is null or old.assignee_id <> auth.uid() then
    raise exception 'Anda tidak berhak mengubah tugas ulang tahun ini';
  end if;
  if new.id is distinct from old.id
     or new.birthday_user_id is distinct from old.birthday_user_id
     or new.year is distinct from old.year
     or new.assignee_id is distinct from old.assignee_id
     or new.created_at is distinct from old.created_at then
    raise exception 'Anggota hanya dapat mengubah status, tautan aset, dan catatan';
  end if;
  return new;
end;
$$;

create trigger medinfo_birthday_tasks_guard_update
before update on public.medinfo_birthday_tasks
for each row execute function public.medinfo_guard_birthday_tasks_update();

-- medinfo_drive_links: non-admin tidak boleh memindahkan kepemilikan created_by.
create or replace function public.medinfo_guard_drive_links_update()
returns trigger
language plpgsql
as $$
begin
  if coalesce(auth.jwt() ->> 'role', '') = 'service_role'
     or current_user in ('postgres', 'supabase_admin') then
    return new;
  end if;
  if not public.medinfo_is_admin() and new.created_by is distinct from old.created_by then
    raise exception 'Hanya Presma/Kadep yang dapat mengubah pembuat tautan';
  end if;
  return new;
end;
$$;

create trigger medinfo_drive_links_guard_update
before update on public.medinfo_drive_links
for each row execute function public.medinfo_guard_drive_links_update();

-- ============================================================================
-- Row Level Security
-- ============================================================================

alter table public.medinfo_profiles enable row level security;
alter table public.medinfo_projects enable row level security;
alter table public.medinfo_project_tasks enable row level security;
alter table public.medinfo_project_updates enable row level security;
alter table public.medinfo_important_days enable row level security;
alter table public.medinfo_content_assignments enable row level security;
alter table public.medinfo_birthday_tasks enable row level security;
alter table public.medinfo_drive_links enable row level security;
alter table public.medinfo_reminder_settings enable row level security;
alter table public.medinfo_reminder_logs enable row level security;

-- medinfo_profiles ------------------------------------------------------------------
create policy "medinfo_profiles_select_authenticated"
on public.medinfo_profiles for select
to authenticated
using (id = auth.uid() or public.medinfo_is_active_user());

create policy "medinfo_profiles_update_self_or_admin"
on public.medinfo_profiles for update
to authenticated
using (public.medinfo_is_admin() or (id = auth.uid() and public.medinfo_is_active_user()))
with check (public.medinfo_is_admin() or (id = auth.uid() and public.medinfo_is_active_user()));

-- medinfo_projects ------------------------------------------------------------------
create policy "medinfo_projects_select_active"
on public.medinfo_projects for select
to authenticated
using (public.medinfo_is_active_user());

create policy "medinfo_projects_insert_admin"
on public.medinfo_projects for insert
to authenticated
with check (public.medinfo_is_admin() and created_by = auth.uid());

create policy "medinfo_projects_update_admin"
on public.medinfo_projects for update
to authenticated
using (public.medinfo_is_admin())
with check (public.medinfo_is_admin());

create policy "medinfo_projects_delete_admin"
on public.medinfo_projects for delete
to authenticated
using (public.medinfo_is_admin());

-- medinfo_project_tasks -------------------------------------------------------------
create policy "medinfo_project_tasks_select_active"
on public.medinfo_project_tasks for select
to authenticated
using (public.medinfo_is_active_user());

create policy "medinfo_project_tasks_insert_admin"
on public.medinfo_project_tasks for insert
to authenticated
with check (public.medinfo_is_admin());

create policy "medinfo_project_tasks_update_admin_or_assignee"
on public.medinfo_project_tasks for update
to authenticated
using (public.medinfo_is_admin() or (assignee_id = auth.uid() and public.medinfo_is_active_user()))
with check (public.medinfo_is_admin() or (assignee_id = auth.uid() and public.medinfo_is_active_user()));

create policy "medinfo_project_tasks_delete_admin"
on public.medinfo_project_tasks for delete
to authenticated
using (public.medinfo_is_admin());

-- medinfo_project_updates -----------------------------------------------------------
create policy "medinfo_project_updates_select_active"
on public.medinfo_project_updates for select
to authenticated
using (public.medinfo_is_active_user());

create policy "medinfo_project_updates_insert_admin"
on public.medinfo_project_updates for insert
to authenticated
with check (public.medinfo_is_admin() and user_id = auth.uid());

-- medinfo_important_days ------------------------------------------------------------
create policy "medinfo_important_days_select_active"
on public.medinfo_important_days for select
to authenticated
using (public.medinfo_is_active_user());

create policy "medinfo_important_days_insert_admin"
on public.medinfo_important_days for insert
to authenticated
with check (public.medinfo_is_admin());

create policy "medinfo_important_days_update_admin"
on public.medinfo_important_days for update
to authenticated
using (public.medinfo_is_admin())
with check (public.medinfo_is_admin());

create policy "medinfo_important_days_delete_admin"
on public.medinfo_important_days for delete
to authenticated
using (public.medinfo_is_admin());

-- medinfo_content_assignments -------------------------------------------------------
create policy "medinfo_content_assignments_select_active"
on public.medinfo_content_assignments for select
to authenticated
using (public.medinfo_is_active_user());

create policy "medinfo_content_assignments_insert_admin"
on public.medinfo_content_assignments for insert
to authenticated
with check (public.medinfo_is_admin());

create policy "medinfo_content_assignments_update_admin_or_assignee"
on public.medinfo_content_assignments for update
to authenticated
using (public.medinfo_is_admin() or (assignee_id = auth.uid() and public.medinfo_is_active_user()))
with check (public.medinfo_is_admin() or (assignee_id = auth.uid() and public.medinfo_is_active_user()));

create policy "medinfo_content_assignments_delete_admin"
on public.medinfo_content_assignments for delete
to authenticated
using (public.medinfo_is_admin());

-- medinfo_birthday_tasks ------------------------------------------------------------
create policy "medinfo_birthday_tasks_select_active"
on public.medinfo_birthday_tasks for select
to authenticated
using (public.medinfo_is_active_user());

create policy "medinfo_birthday_tasks_insert_admin"
on public.medinfo_birthday_tasks for insert
to authenticated
with check (public.medinfo_is_admin());

create policy "medinfo_birthday_tasks_update_admin_or_assignee"
on public.medinfo_birthday_tasks for update
to authenticated
using (public.medinfo_is_admin() or (assignee_id = auth.uid() and public.medinfo_is_active_user()))
with check (public.medinfo_is_admin() or (assignee_id = auth.uid() and public.medinfo_is_active_user()));

create policy "medinfo_birthday_tasks_delete_admin"
on public.medinfo_birthday_tasks for delete
to authenticated
using (public.medinfo_is_admin());

-- medinfo_drive_links ---------------------------------------------------------------
create policy "medinfo_drive_links_select_active"
on public.medinfo_drive_links for select
to authenticated
using (public.medinfo_is_active_user());

create policy "medinfo_drive_links_insert_active"
on public.medinfo_drive_links for insert
to authenticated
with check (public.medinfo_is_active_user() and created_by = auth.uid());

create policy "medinfo_drive_links_update_owner_or_admin"
on public.medinfo_drive_links for update
to authenticated
using (public.medinfo_is_admin() or (created_by = auth.uid() and public.medinfo_is_active_user()))
with check (public.medinfo_is_admin() or (created_by = auth.uid() and public.medinfo_is_active_user()));

create policy "medinfo_drive_links_delete_owner_or_admin"
on public.medinfo_drive_links for delete
to authenticated
using (public.medinfo_is_admin() or (created_by = auth.uid() and public.medinfo_is_active_user()));

-- medinfo_reminder_settings ---------------------------------------------------------
create policy "medinfo_reminder_settings_admin_all"
on public.medinfo_reminder_settings for all
to authenticated
using (public.medinfo_is_admin())
with check (public.medinfo_is_admin());

-- medinfo_reminder_logs: hanya admin yang boleh membaca (penulisan lewat service role)
create policy "medinfo_reminder_logs_select_admin"
on public.medinfo_reminder_logs for select
to authenticated
using (public.medinfo_is_admin());

-- ============================================================================
-- Seed pengaturan reminder default
-- ============================================================================
insert into public.medinfo_reminder_settings (event_type, days_before, enabled, send_time) values
  ('PROJECT_DEADLINE', 3, true, '08:00'),
  ('PROJECT_DEADLINE', 1, true, '08:00'),
  ('PROJECT_DEADLINE', 0, true, '08:00'),
  ('TASK_DEADLINE', 3, true, '08:00'),
  ('TASK_DEADLINE', 1, true, '08:00'),
  ('TASK_DEADLINE', 0, true, '08:00'),
  ('CONTENT', 3, true, '08:00'),
  ('CONTENT', 1, true, '08:00'),
  ('BIRTHDAY', 1, true, '08:00'),
  ('BIRTHDAY', 0, true, '08:00')
on conflict (event_type, days_before) do nothing;
