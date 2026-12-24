-- ============================================================================
-- 0004_manual_project_task_people.sql
-- Penanggung jawab proker & tugas kini diketik manual (nama orang), tidak lagi
-- terikat akun login (medinfo_profiles). Data lama di-backfill dari profil.
-- Jalankan di SQL Editor Supabase setelah 0003_bem_members_and_cleanup.sql.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1) Proker: owner_id (uuid akun) -> owner_name (teks manual)
-- ----------------------------------------------------------------------------
alter table public.medinfo_projects
  add column if not exists owner_name text;

update public.medinfo_projects p
   set owner_name = pr.name
  from public.medinfo_profiles pr
 where p.owner_id = pr.id
   and p.owner_name is null;

alter table public.medinfo_projects
  drop column if exists owner_id;

alter table public.medinfo_projects
  drop constraint if exists medinfo_projects_owner_name_check;
alter table public.medinfo_projects
  add constraint medinfo_projects_owner_name_check
  check (owner_name is null or length(trim(owner_name)) > 0);

-- ----------------------------------------------------------------------------
-- 2) Tugas: assignee_id (uuid akun) -> assignee_name (teks manual)
-- ----------------------------------------------------------------------------
alter table public.medinfo_project_tasks
  add column if not exists assignee_name text;

update public.medinfo_project_tasks t
   set assignee_name = pr.name
  from public.medinfo_profiles pr
 where t.assignee_id = pr.id
   and t.assignee_name is null;

-- Non-admin tidak lagi bisa dikaitkan ke tugas lewat akun: update khusus admin.
drop trigger if exists medinfo_project_tasks_guard_update on public.medinfo_project_tasks;
drop function if exists public.medinfo_guard_project_tasks_update();

drop policy if exists "medinfo_project_tasks_update_admin_or_assignee" on public.medinfo_project_tasks;
create policy "medinfo_project_tasks_update_admin"
on public.medinfo_project_tasks for update
to authenticated
using (public.medinfo_is_admin())
with check (public.medinfo_is_admin());

drop index if exists public.medinfo_project_tasks_assignee_idx;

alter table public.medinfo_project_tasks
  drop column if exists assignee_id;

alter table public.medinfo_project_tasks
  drop constraint if exists medinfo_project_tasks_assignee_name_check;
alter table public.medinfo_project_tasks
  add constraint medinfo_project_tasks_assignee_name_check
  check (assignee_name is null or length(trim(assignee_name)) > 0);
