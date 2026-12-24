import { supabase } from '@/lib/supabase'
import type { Priority, Project, ProjectTask, ProjectStatus, ProjectType, ProjectUpdate, TaskStatus } from '@/lib/types'
import { normalizeProjectStatus } from '@/lib/domain/workflow'

function unwrap<T>(result: { data: T | null; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message)
  return result.data as T
}

async function currentUserId(): Promise<string> {
  const { data, error } = await supabase.auth.getUser()
  if (error || !data.user) throw new Error('Sesi sudah tidak berlaku. Silakan masuk lagi ya.')
  return data.user.id
}

export interface ProjectInput {
  title: string
  description?: string | null
  type: ProjectType
  status?: ProjectStatus
  priority?: Priority
  start_date?: string | null
  end_date?: string | null
  owner_name?: string | null
  progress?: number
}

export async function listProjects(): Promise<Project[]> {
  return unwrap(
    await supabase
      .from('medinfo_projects')
      .select('*')
      .order('end_date', { ascending: true, nullsFirst: false })
      .order('created_at', { ascending: false }),
  )
}

export async function getProject(id: string): Promise<Project> {
  return unwrap(await supabase.from('medinfo_projects').select('*').eq('id', id).single())
}

export async function createProject(input: ProjectInput): Promise<Project> {
  const uid = await currentUserId()
  const base = { ...input, created_by: uid }
  const normalized = normalizeProjectStatus(base.status ?? 'PERENCANAAN', base.progress ?? 0)
  return unwrap(
    await supabase
      .from('medinfo_projects')
      .insert({
        ...base,
        ...normalized,
        title: input.title.trim(),
        owner_name: input.owner_name?.trim() || null,
      })
      .select('*')
      .single(),
  )
}

export async function updateProject(id: string, patch: Partial<ProjectInput>): Promise<Project> {
  const current = await getProject(id)
  const nextStatus = patch.status ?? current.status
  const nextProgress = patch.progress ?? current.progress
  const normalized = normalizeProjectStatus(nextStatus, nextProgress)
  const clean: Record<string, unknown> = { ...patch, ...normalized }
  if (typeof patch.title === 'string') clean.title = patch.title.trim()
  if (patch.owner_name !== undefined) clean.owner_name = patch.owner_name?.trim() || null
  return unwrap(
    await supabase.from('medinfo_projects').update(clean).eq('id', id).select('*').single(),
  )
}

export async function deleteProject(id: string): Promise<void> {
  const { error } = await supabase.from('medinfo_projects').delete().eq('id', id)
  if (error) throw new Error(error.message)
}

// ---------------------------------------------------------------------------
// Tugas proker
// ---------------------------------------------------------------------------

export interface TaskInput {
  project_id: string
  title: string
  assignee_name?: string | null
  due_date?: string | null
  status?: TaskStatus
  notes?: string | null
}

export async function listTasks(projectId?: string): Promise<ProjectTask[]> {
  let query = supabase.from('medinfo_project_tasks').select('*').order('due_date', { ascending: true, nullsFirst: false })
  if (projectId) query = query.eq('project_id', projectId)
  return unwrap(await query)
}

export async function createTask(input: TaskInput): Promise<ProjectTask> {
  return unwrap(
    await supabase
      .from('medinfo_project_tasks')
      .insert({
        ...input,
        title: input.title.trim(),
        assignee_name: input.assignee_name?.trim() || null,
      })
      .select('*')
      .single(),
  )
}

export async function updateTask(id: string, patch: Partial<TaskInput>): Promise<ProjectTask> {
  const clean: Record<string, unknown> = { ...patch }
  if (typeof patch.title === 'string') clean.title = patch.title.trim()
  if (patch.assignee_name !== undefined) clean.assignee_name = patch.assignee_name?.trim() || null
  return unwrap(await supabase.from('medinfo_project_tasks').update(clean).eq('id', id).select('*').single())
}

export async function deleteTask(id: string): Promise<void> {
  const { error } = await supabase.from('medinfo_project_tasks').delete().eq('id', id)
  if (error) throw new Error(error.message)
}

// ---------------------------------------------------------------------------
// Riwayat update proker
// ---------------------------------------------------------------------------

export async function listProjectUpdates(projectId: string): Promise<ProjectUpdate[]> {
  return unwrap(
    await supabase
      .from('medinfo_project_updates')
      .select('*')
      .eq('project_id', projectId)
      .order('created_at', { ascending: false }),
  )
}

export async function addProjectUpdate(
  projectId: string,
  content: string,
  progressSnapshot?: number | null,
): Promise<ProjectUpdate> {
  const uid = await currentUserId()
  return unwrap(
    await supabase
      .from('medinfo_project_updates')
      .insert({
        project_id: projectId,
        user_id: uid,
        content: content.trim(),
        progress_snapshot: progressSnapshot ?? null,
      })
      .select('*')
      .single(),
  )
}
