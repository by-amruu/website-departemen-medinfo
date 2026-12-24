<script setup lang="ts">
import { onMounted, ref, computed, reactive } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import {
  getProject,
  updateProject,
  deleteProject,
  listTasks,
  createTask,
  updateTask,
  deleteTask,
  listProjectUpdates,
  addProjectUpdate,
} from '@/lib/services/projects'
import { listProfiles } from '@/lib/services/profiles'
import { formatDateId } from '@/lib/domain/dates'
import { PROJECT_TRANSITIONS, TASK_TRANSITIONS, canTransitionTask, isTaskOverdue } from '@/lib/domain/workflow'
import {
  PROJECT_STATUS_LABEL,
  PROJECT_TYPE_LABEL,
  PRIORITY_LABEL,
  TASK_STATUS_LABEL,
} from '@/lib/labels'
import { wibToday } from '@/lib/domain/dates'
import { errorMessage } from '@/lib/ui'
import { toastConfirm, toastError, toastSuccess } from '@/lib/toast'
import type {
  Priority,
  Profile,
  Project,
  ProjectStatus,
  ProjectTask,
  ProjectType,
  ProjectUpdate,
  TaskStatus,
} from '@/lib/types'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()
const projectId = computed(() => String(route.params.id))

const loading = ref(true)
const error = ref('')

const project = ref<Project | null>(null)
const members = ref<Profile[]>([])
const tasks = ref<ProjectTask[]>([])
const updates = ref<ProjectUpdate[]>([])

const projectForm = reactive({
  title: '',
  description: '',
  type: 'MEDINFO' as ProjectType,
  status: 'PERENCANAAN' as ProjectStatus,
  priority: 'SEDANG' as Priority,
  owner_id: '',
  start_date: '',
  end_date: '',
  progress: 0,
})

const statusOptions = computed<ProjectStatus[]>(() => {
  if (!project.value) return []
  return [...new Set([project.value.status, ...PROJECT_TRANSITIONS[project.value.status]])]
})

const taskForm = reactive({ title: '', assignee_id: '', due_date: '' })
const taskEdits = reactive<Record<string, { title: string; assignee_id: string; due_date: string; status: TaskStatus; notes: string }>>({})
const updateForm = reactive({ content: '', progress: '' })

const today = wibToday()

function memberName(id: string | null | undefined): string {
  if (!id) return '-'
  return members.value.find((m) => m.id === id)?.name ?? '-'
}

function editTask(id: string) {
  return taskEdits[id] as { title: string; assignee_id: string; due_date: string; status: TaskStatus; notes: string }
}

function canEditTask(task: ProjectTask): boolean {
  return auth.admin || task.assignee_id === auth.profile?.id
}

function taskStatusOptions(task: ProjectTask): TaskStatus[] {
  return [...new Set([task.status, ...TASK_TRANSITIONS[task.status]])]
}

function applyProject(p: Project) {
  project.value = p
  projectForm.title = p.title
  projectForm.description = p.description ?? ''
  projectForm.type = p.type
  projectForm.status = p.status
  projectForm.priority = p.priority
  projectForm.owner_id = p.owner_id ?? ''
  projectForm.start_date = p.start_date ?? ''
  projectForm.end_date = p.end_date ?? ''
  projectForm.progress = p.progress
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const [p, m, t, u] = await Promise.all([
      getProject(projectId.value),
      listProfiles(false),
      listTasks(projectId.value),
      listProjectUpdates(projectId.value),
    ])
    members.value = m
    applyProject(p)
    tasks.value = t
    updates.value = u
    for (const key of Object.keys(taskEdits)) delete taskEdits[key]
    for (const task of t) {
      taskEdits[task.id] = {
        title: task.title,
        assignee_id: task.assignee_id ?? '',
        due_date: task.due_date ?? '',
        status: task.status,
        notes: task.notes ?? '',
      }
    }
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}

async function run(action: () => Promise<void>, successMessage?: string) {
  try {
    await action()
    if (successMessage) toastSuccess(successMessage)
  } catch (e) {
    toastError(errorMessage(e))
  }
}

function saveProject() {
  return run(async () => {
    await updateProject(projectId.value, {
      title: projectForm.title,
      description: projectForm.description || null,
      type: projectForm.type,
      status: projectForm.status,
      priority: projectForm.priority,
      owner_id: projectForm.owner_id || null,
      start_date: projectForm.start_date || null,
      end_date: projectForm.end_date || null,
      progress: Number(projectForm.progress),
    })
    await load()
  }, 'Proker diperbarui.')
}

function removeProject() {
  toastConfirm({
    title: 'Hapus proker?',
    message: 'Proker beserta semua tugas dan riwayatnya akan dihapus.',
    onConfirm: async () => {
      await deleteProject(projectId.value)
      await router.push('/proker')
      toastSuccess('Proker dihapus.')
    },
  })
}

function addTask() {
  return run(async () => {
    await createTask({
      project_id: projectId.value,
      title: taskForm.title,
      assignee_id: taskForm.assignee_id || null,
      due_date: taskForm.due_date || null,
    })
    taskForm.title = ''
    taskForm.assignee_id = ''
    taskForm.due_date = ''
    await load()
  }, 'Tugas ditambahkan.')
}

function saveTask(task: ProjectTask) {
  const edit = taskEdits[task.id]
  if (!edit) return
  return run(async () => {
    if (auth.admin) {
      await updateTask(task.id, {
        title: edit.title,
        assignee_id: edit.assignee_id || null,
        due_date: edit.due_date || null,
        status: edit.status,
        notes: edit.notes || null,
      })
    } else {
      await updateTask(task.id, { status: edit.status, notes: edit.notes || null })
    }
    await load()
  }, 'Tugas diperbarui.')
}

function completeTask(task: ProjectTask) {
  return run(async () => {
    if (!canTransitionTask(task.status, 'SELESAI')) throw new Error('Status tugas tidak dapat langsung diselesaikan')
    await updateTask(task.id, { status: 'SELESAI' })
    await load()
  }, 'Tugas diselesaikan.')
}

function removeTask(id: string) {
  toastConfirm({
    title: 'Hapus tugas?',
    message: 'Tugas ini akan dihapus dari proker.',
    onConfirm: async () => {
      await deleteTask(id)
      await load()
      toastSuccess('Tugas dihapus.')
    },
  })
}

function addUpdate() {
  return run(async () => {
    const snapshot = updateForm.progress === '' ? null : Number(updateForm.progress)
    await addProjectUpdate(projectId.value, updateForm.content, snapshot)
    updateForm.content = ''
    updateForm.progress = ''
    await load()
  }, 'Update progres ditambahkan.')
}

onMounted(load)
</script>

<template>
  <div class="space-y-4">
    <div class="flex items-center justify-between gap-2">
      <RouterLink to="/proker" class="text-sm underline">← Kembali ke daftar proker</RouterLink>
      <button
        v-if="auth.admin"
        class="rounded border border-red-300 px-2 py-1 text-xs text-red-700"
        @click="removeProject"
      >
        Hapus proker
      </button>
    </div>

    <p v-if="error" class="rounded border border-red-300 bg-red-50 p-2 text-sm text-red-700">{{ error }}</p>
    <p v-if="loading" class="text-sm text-gray-500">Memuat...</p>

    <template v-else-if="project">
      <section class="space-y-3 rounded border bg-white p-4">
        <div class="flex flex-wrap items-baseline justify-between gap-2">
          <h1 class="text-xl font-semibold">{{ project.title }}</h1>
          <span class="text-xs text-gray-500">
            {{ PROJECT_TYPE_LABEL[project.type] }} · {{ PROJECT_STATUS_LABEL[project.status] }} · Progres {{ project.progress }}%
          </span>
        </div>
        <p v-if="!auth.admin" class="text-sm whitespace-pre-line">{{ project.description || 'Tidak ada deskripsi.' }}</p>

        <form v-if="auth.admin" class="space-y-3" @submit.prevent="saveProject">
          <input v-model="projectForm.title" required class="w-full rounded border px-2 py-1" placeholder="Judul" />
          <textarea v-model="projectForm.description" class="w-full rounded border px-2 py-1" placeholder="Deskripsi" />
          <div class="flex flex-wrap gap-3 text-sm">
            <label>Tipe
              <select v-model="projectForm.type" class="ml-1 rounded border px-2 py-1">
                <option value="MEDINFO">Medinfo</option>
                <option value="BEM">BEM</option>
              </select>
            </label>
            <label>Status
              <select v-model="projectForm.status" class="ml-1 rounded border px-2 py-1">
                <option v-for="s in statusOptions" :key="s" :value="s">{{ PROJECT_STATUS_LABEL[s] }}</option>
              </select>
            </label>
            <label>Prioritas
              <select v-model="projectForm.priority" class="ml-1 rounded border px-2 py-1">
                <option v-for="(label, key) in PRIORITY_LABEL" :key="key" :value="key">{{ label }}</option>
              </select>
            </label>
            <label>PIC
              <select v-model="projectForm.owner_id" class="ml-1 rounded border px-2 py-1">
                <option value="">-</option>
                <option v-for="m in members" :key="m.id" :value="m.id">{{ m.name }}</option>
              </select>
            </label>
          </div>
          <div class="flex flex-wrap gap-3 text-sm">
            <label>Mulai <input v-model="projectForm.start_date" type="date" class="ml-1 rounded border px-2 py-1" /></label>
            <label>Selesai <input v-model="projectForm.end_date" type="date" class="ml-1 rounded border px-2 py-1" /></label>
            <label>Progres (%) <input v-model.number="projectForm.progress" type="number" min="0" max="100" class="ml-1 w-20 rounded border px-2 py-1" /></label>
          </div>
          <button type="submit" class="rounded bg-gray-900 px-3 py-1 text-sm text-white">Simpan perubahan</button>
        </form>
        <p v-else class="text-sm text-gray-600">
          PIC: {{ memberName(project.owner_id) }}
          <span v-if="project.start_date || project.end_date">
            · {{ project.start_date ? formatDateId(project.start_date) : '?' }} – {{ project.end_date ? formatDateId(project.end_date) : '?' }}
          </span>
        </p>
      </section>

      <section class="space-y-3 rounded border bg-white p-4">
        <h2 class="font-semibold">Tugas</h2>
        <p v-if="tasks.length === 0" class="text-sm text-gray-500">Belum ada tugas.</p>
        <div v-for="task in tasks" :key="task.id" class="space-y-2 rounded border p-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <template v-if="auth.admin">
              <input v-model="editTask(task.id).title" class="flex-1 rounded border px-2 py-1 text-sm" />
            </template>
            <span v-else class="font-medium">{{ task.title }}</span>
            <span v-if="isTaskOverdue(task.due_date, today, task.status)" class="text-xs text-red-600">Terlambat</span>
          </div>
          <div class="flex flex-wrap items-end gap-3 text-sm">
            <template v-if="auth.admin">
              <label>Assignee
                <select v-model="editTask(task.id).assignee_id" class="ml-1 rounded border px-2 py-1">
                  <option value="">-</option>
                  <option v-for="m in members" :key="m.id" :value="m.id">{{ m.name }}</option>
                </select>
              </label>
              <label>Jatuh tempo
                <input v-model="editTask(task.id).due_date" type="date" class="ml-1 rounded border px-2 py-1" />
              </label>
            </template>
            <span v-else class="text-xs text-gray-500">
              Assignee: {{ memberName(task.assignee_id) }}
              <span v-if="task.due_date"> · jatuh tempo {{ formatDateId(task.due_date) }}</span>
            </span>
            <template v-if="canEditTask(task)">
              <label>Status
                <select v-model="editTask(task.id).status" class="ml-1 rounded border px-2 py-1">
                  <option v-for="s in taskStatusOptions(task)" :key="s" :value="s">{{ TASK_STATUS_LABEL[s] }}</option>
                </select>
              </label>
              <input v-model="editTask(task.id).notes" placeholder="Catatan" class="flex-1 rounded border px-2 py-1" />
              <button type="button" class="rounded border px-2 py-1" @click="saveTask(task)">Simpan</button>
              <button
                v-if="task.status !== 'SELESAI' && canTransitionTask(task.status, 'SELESAI')"
                type="button"
                class="rounded border px-2 py-1"
                @click="completeTask(task)"
              >
                Selesaikan
              </button>
            </template>
            <button
              v-if="auth.admin"
              type="button"
              class="rounded border border-red-300 px-2 py-1 text-xs text-red-700"
              @click="removeTask(task.id)"
            >
              Hapus
            </button>
          </div>
        </div>

        <form v-if="auth.admin" class="flex flex-wrap items-end gap-3 text-sm" @submit.prevent="addTask">
          <input v-model="taskForm.title" required placeholder="Judul tugas baru" class="flex-1 rounded border px-2 py-1" />
          <label>Assignee
            <select v-model="taskForm.assignee_id" class="ml-1 rounded border px-2 py-1">
              <option value="">-</option>
              <option v-for="m in members" :key="m.id" :value="m.id">{{ m.name }}</option>
            </select>
          </label>
          <label>Jatuh tempo <input v-model="taskForm.due_date" type="date" class="ml-1 rounded border px-2 py-1" /></label>
          <button type="submit" class="rounded bg-gray-900 px-3 py-1 text-white">Tambah tugas</button>
        </form>
      </section>

      <section class="space-y-3 rounded border bg-white p-4">
        <h2 class="font-semibold">Riwayat update progres</h2>
        <form v-if="auth.admin" class="space-y-2" @submit.prevent="addUpdate">
          <textarea v-model="updateForm.content" required placeholder="Tulis update progres..." class="w-full rounded border px-2 py-1 text-sm" />
          <div class="flex items-end gap-3 text-sm">
            <label>Progres baru (%) <input v-model="updateForm.progress" type="number" min="0" max="100" class="ml-1 w-20 rounded border px-2 py-1" /></label>
            <button type="submit" class="rounded bg-gray-900 px-3 py-1 text-white">Tambah update</button>
          </div>
        </form>
        <p v-if="updates.length === 0" class="text-sm text-gray-500">Belum ada update.</p>
        <ul v-else class="space-y-2 text-sm">
          <li v-for="u in updates" :key="u.id" class="rounded border p-2">
            <div class="text-xs text-gray-500">
              {{ memberName(u.user_id) }} · {{ new Date(u.created_at).toLocaleString('id-ID') }}
              <span v-if="u.progress_snapshot !== null"> · progres {{ u.progress_snapshot }}%</span>
            </div>
            <p class="whitespace-pre-line">{{ u.content }}</p>
          </li>
        </ul>
      </section>
    </template>
  </div>
</template>
