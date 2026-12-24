<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, computed, reactive, watch, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import gsap from 'gsap'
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
import { prefersReducedMotion, useAppearOnReady, useRowReveal } from '@/lib/motion'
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

const rootRef = ref<HTMLElement | null>(null)
const progressBar = ref<HTMLElement | null>(null)
const taskListRef = ref<HTMLElement | null>(null)
const updatesRef = ref<HTMLElement | null>(null)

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
  owner_name: '',
  start_date: '',
  end_date: '',
  progress: 0,
})

const statusOptions = computed<ProjectStatus[]>(() => {
  if (!project.value) return []
  return [...new Set([project.value.status, ...PROJECT_TRANSITIONS[project.value.status]])]
})

const taskForm = reactive({ title: '', assignee_name: '', due_date: '' })
const taskEdits = reactive<Record<string, { title: string; assignee_name: string; due_date: string; status: TaskStatus; notes: string }>>({})
const updateForm = reactive({ content: '', progress: '' })

const today = wibToday()

function memberName(id: string | null | undefined): string {
  if (!id) return '-'
  return members.value.find((m) => m.id === id)?.name ?? '-'
}

function editTask(id: string) {
  return taskEdits[id] as { title: string; assignee_name: string; due_date: string; status: TaskStatus; notes: string }
}

function canEditTask(_task: ProjectTask): boolean {
  return auth.admin
}

function taskStatusOptions(task: ProjectTask): TaskStatus[] {
  return [...new Set([task.status, ...TASK_TRANSITIONS[task.status]])]
}

function statusTone(status: ProjectStatus): string {
  if (status === 'BERJALAN' || status === 'REVIEW') return 'text-navy'
  if (status === 'SELESAI' || status === 'DIBATALKAN') return 'text-muted'
  if (status === 'DITUNDA') return 'text-alert'
  return 'text-ink-soft'
}

function taskTone(status: TaskStatus): string {
  if (status === 'DIKERJAKAN') return 'text-navy'
  if (status === 'SELESAI') return 'text-muted'
  return 'text-ink-soft'
}

function rowNumber(index: number): string {
  return String(index + 1).padStart(2, '0')
}

function applyProject(p: Project) {
  project.value = p
  projectForm.title = p.title
  projectForm.description = p.description ?? ''
  projectForm.type = p.type
  projectForm.status = p.status
  projectForm.priority = p.priority
  projectForm.owner_name = p.owner_name ?? ''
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
        assignee_name: task.assignee_name ?? '',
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
      owner_name: projectForm.owner_name || null,
      start_date: projectForm.start_date || null,
      end_date: projectForm.end_date || null,
      progress: Number(projectForm.progress),
    })
    await load()
  }, 'Prokere wis diowahi.')
}

function removeProject() {
  toastConfirm({
    title: 'Hapus proker kiye?',
    message: 'Prokere karo tugas lan riwayate bakal melu ilang kabeh ya.',
    onConfirm: async () => {
      await deleteProject(projectId.value)
      await router.push('/proker')
      toastSuccess('Prokere wis dihapus.')
    },
  })
}

function addTask() {
  return run(async () => {
    await createTask({
      project_id: projectId.value,
      title: taskForm.title,
      assignee_name: taskForm.assignee_name || null,
      due_date: taskForm.due_date || null,
    })
    taskForm.title = ''
    taskForm.assignee_name = ''
    taskForm.due_date = ''
    await load()
  }, 'Tugase wis ditambahi.')
}

function saveTask(task: ProjectTask) {
  const edit = taskEdits[task.id]
  if (!edit) return
  return run(async () => {
    if (auth.admin) {
      await updateTask(task.id, {
        title: edit.title,
        assignee_name: edit.assignee_name || null,
        due_date: edit.due_date || null,
        status: edit.status,
        notes: edit.notes || null,
      })
    } else {
      await updateTask(task.id, { status: edit.status, notes: edit.notes || null })
    }
    await load()
  }, 'Tugase wis diowahi.')
}

function completeTask(task: ProjectTask) {
  return run(async () => {
    if (!canTransitionTask(task.status, 'SELESAI')) throw new Error('Tugase ora bisa langsung dirampungna, status-e kudu diganti disit.')
    await updateTask(task.id, { status: 'SELESAI' })
    await load()
  }, 'Tugase wis rampung.')
}

function removeTask(id: string) {
  toastConfirm({
    title: 'Hapus tugas kiye?',
    message: 'Tugas kiye arep dicabut sekang prokere.',
    onConfirm: async () => {
      await deleteTask(id)
      await load()
      toastSuccess('Tugase wis dihapus.')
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
  }, 'Update-e wis dicathet.')
}

// Bar progres di kepala proker: tumbuh dari posisi sebelumnya menuju progres terbaru.
let shownProgress = 0
watch(
  () => project.value?.progress,
  async (progress) => {
    if (progress === undefined || progress === null) return
    await nextTick()
    const el = progressBar.value
    if (!el) return
    const prev = shownProgress
    shownProgress = progress
    if (prefersReducedMotion()) {
      gsap.set(el, { scaleX: 1 })
      return
    }
    if (prev === progress) return
    const fromScale = progress > 0 ? Math.min(1, prev / progress) : 0
    gsap.fromTo(
      el,
      { scaleX: fromScale },
      { scaleX: 1, duration: 0.75, ease: 'power3.out', overwrite: 'auto' },
    )
  },
  { flush: 'post' },
)

useAppearOnReady(rootRef, () => !loading.value && !!project.value)
useRowReveal(taskListRef, () => tasks.value.map((t) => t.id).join('|'))
useRowReveal(updatesRef, () => updates.value.map((u) => u.id).join('|'))

onMounted(load)

onBeforeUnmount(() => {
  if (progressBar.value) gsap.killTweensOf(progressBar.value)
})
</script>

<template>
  <div ref="rootRef" class="space-y-8">
    <div data-reveal class="flex flex-wrap items-center justify-between gap-3">
      <RouterLink to="/proker" class="eyebrow transition-colors hover:text-navy">← Balik nang daftar proker</RouterLink>
      <button v-if="auth.admin" type="button" class="btn btn-danger btn-sm" @click="removeProject">
        Hapus proker
      </button>
    </div>

    <p v-if="error" class="notice-error">{{ error }}</p>
    <p v-if="loading" class="eyebrow">Sabar, lagi dimuat...</p>

    <template v-else-if="project">
      <!-- Kepala proker -->
      <header data-appear class="space-y-4">
        <div class="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span class="eyebrow">{{ PROJECT_TYPE_LABEL[project.type] }}</span>
          <span class="text-rule" aria-hidden="true">/</span>
          <span class="inline-flex items-center gap-2 text-xs text-ink-soft">
            <span class="mark" :class="statusTone(project.status)" aria-hidden="true"></span>
            {{ PROJECT_STATUS_LABEL[project.status] }}
          </span>
          <span class="text-rule" aria-hidden="true">/</span>
          <span class="eyebrow">Prioritas {{ PRIORITY_LABEL[project.priority] }}</span>
        </div>

        <h1 class="page-title">{{ project.title }}</h1>

        <dl class="grid grid-cols-2 gap-x-6 gap-y-4 border-y border-rule py-4 sm:grid-cols-4">
          <div>
            <dt class="eyebrow">Sing tanggung jawab</dt>
            <dd class="mt-1 text-sm font-medium">{{ project.owner_name || '—' }}</dd>
          </div>
          <div>
            <dt class="eyebrow">Mulai</dt>
            <dd class="num mt-1 text-xs">{{ project.start_date ? formatDateId(project.start_date) : '—' }}</dd>
          </div>
          <div>
            <dt class="eyebrow">Tenggate</dt>
            <dd class="num mt-1 text-xs">{{ project.end_date ? formatDateId(project.end_date) : '—' }}</dd>
          </div>
          <div>
            <dt class="eyebrow">Progres</dt>
            <dd class="num mt-1 text-xs">{{ project.progress }}%</dd>
          </div>
        </dl>

        <div class="h-[3px] w-full overflow-hidden bg-rule" aria-hidden="true">
          <div
            ref="progressBar"
            class="h-full origin-left bg-navy"
            :style="{ width: `${project.progress}%` }"
          ></div>
        </div>

        <p v-if="!auth.admin" class="max-w-3xl whitespace-pre-line text-sm leading-relaxed text-ink-soft">
          {{ project.description || 'Deskripsine urung ana.' }}
        </p>
      </header>

      <!-- Form edit proker (admin) -->
      <form v-if="auth.admin" data-appear class="ledger space-y-5 pt-4" @submit.prevent="saveProject">
        <h2 class="section-title">Ubah proker</h2>
        <div class="grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-12">
          <label class="sm:col-span-2 lg:col-span-12">
            <span class="field-label">Judul</span>
            <input v-model="projectForm.title" required placeholder="Judul proker" class="input" />
          </label>
          <label class="sm:col-span-2 lg:col-span-12">
            <span class="field-label">Deskripsi</span>
            <textarea v-model="projectForm.description" rows="3" placeholder="Ceritakna prokere kaya ngapa" class="input"></textarea>
          </label>
          <label class="lg:col-span-2">
            <span class="field-label">Tipe</span>
            <select v-model="projectForm.type" class="input">
              <option value="MEDINFO">Medinfo</option>
              <option value="BEM">BEM</option>
            </select>
          </label>
          <label class="lg:col-span-3">
            <span class="field-label">Status</span>
            <select v-model="projectForm.status" class="input">
              <option v-for="s in statusOptions" :key="s" :value="s">{{ PROJECT_STATUS_LABEL[s] }}</option>
            </select>
          </label>
          <label class="lg:col-span-2">
            <span class="field-label">Prioritas</span>
            <select v-model="projectForm.priority" class="input">
              <option v-for="(label, key) in PRIORITY_LABEL" :key="key" :value="key">{{ label }}</option>
            </select>
          </label>
          <label class="lg:col-span-5">
            <span class="field-label">PIC</span>
            <input v-model="projectForm.owner_name" placeholder="Tulis jenenge nang kene" class="input" />
          </label>
          <label class="lg:col-span-3">
            <span class="field-label">Mulai</span>
            <input v-model="projectForm.start_date" type="date" class="input" />
          </label>
          <label class="lg:col-span-3">
            <span class="field-label">Selesai</span>
            <input v-model="projectForm.end_date" type="date" class="input" />
          </label>
          <label class="lg:col-span-2">
            <span class="field-label">Progres (%)</span>
            <input v-model.number="projectForm.progress" type="number" min="0" max="100" class="input" />
          </label>
          <div class="flex items-end sm:col-span-2 lg:col-span-4">
            <button type="submit" class="btn btn-primary">Simpan perubahan</button>
          </div>
        </div>
      </form>

      <!-- Tugas -->
      <section data-appear class="ledger pt-4">
        <div class="flex items-baseline justify-between gap-4">
          <div>
            <p class="eyebrow">Gaweane</p>
            <h2 class="section-title mt-1">Tugas</h2>
          </div>
          <span class="num text-[11px] text-muted">{{ tasks.length }} tugas</span>
        </div>

        <p v-if="tasks.length === 0" class="mt-4 text-sm text-muted">Tugas-e urung ana.</p>

        <template v-else>
          <!-- Kepala kolom (admin) -->
          <div
            v-if="auth.admin"
            class="mt-4 hidden grid-cols-[2rem_1fr] gap-x-3 border-b border-rule pb-2 sm:grid"
          >
            <span></span>
            <div class="grid grid-cols-12 gap-x-5">
              <span class="eyebrow col-span-5">Judul tugas</span>
              <span class="eyebrow col-span-3">Sing tanggung jawab</span>
              <span class="eyebrow col-span-2">Tenggate</span>
              <span class="eyebrow col-span-2">Status</span>
            </div>
          </div>

          <ol ref="taskListRef">
            <li
              v-for="(task, idx) in tasks"
              :key="task.id"
              class="grid grid-cols-[2rem_1fr] gap-x-3 border-b border-rule py-4 last:border-b-0"
            >
              <span class="num pt-1.5 text-[11px] text-muted">{{ rowNumber(idx) }}</span>

              <!-- Admin: edit inline -->
              <div v-if="canEditTask(task)" class="min-w-0 space-y-3">
                <div class="grid gap-x-5 gap-y-2 sm:grid-cols-12">
                  <input
                    v-model="editTask(task.id).title"
                    aria-label="Judul tugas"
                    placeholder="Judul tugas"
                    class="input font-medium sm:col-span-5"
                  />
                  <input
                    v-model="editTask(task.id).assignee_name"
                    aria-label="Sing tanggung jawab"
                    placeholder="Jenenge sapa?"
                    class="input sm:col-span-3"
                  />
                  <input
                    v-model="editTask(task.id).due_date"
                    type="date"
                    aria-label="Tenggate"
                    class="input sm:col-span-2"
                  />
                  <select v-model="editTask(task.id).status" aria-label="Status" class="input sm:col-span-2">
                    <option v-for="s in taskStatusOptions(task)" :key="s" :value="s">{{ TASK_STATUS_LABEL[s] }}</option>
                  </select>
                </div>
                <div class="flex flex-wrap items-end gap-2">
                  <input
                    v-model="editTask(task.id).notes"
                    aria-label="Catatan tugas"
                    placeholder="Catetan (nek ana bae)"
                    class="input min-w-40 flex-1"
                  />
                  <button type="button" class="btn btn-primary btn-sm" @click="saveTask(task)">Simpan</button>
                  <button
                    v-if="task.status !== 'SELESAI' && canTransitionTask(task.status, 'SELESAI')"
                    type="button"
                    class="btn btn-outline btn-sm"
                    @click="completeTask(task)"
                  >
                    Rampungna bae
                  </button>
                  <button type="button" class="btn btn-danger btn-sm" @click="removeTask(task.id)">Hapus</button>
                </div>
                <p v-if="isTaskOverdue(task.due_date, today, task.status)" class="eyebrow eyebrow-alert">
                  Wis klewat tenggate!
                </p>
              </div>

              <!-- Non-admin: baca saja -->
              <div v-else class="min-w-0">
                <div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <span class="font-medium">{{ task.title }}</span>
                  <span v-if="isTaskOverdue(task.due_date, today, task.status)" class="eyebrow eyebrow-alert">
                    Wis klewat tenggate!
                  </span>
                </div>
                <div class="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                  <span class="inline-flex items-center gap-2">
                    <span class="mark" :class="taskTone(task.status)" aria-hidden="true"></span>
                    {{ TASK_STATUS_LABEL[task.status] }}
                  </span>
                  <span>Sing nggarap: {{ task.assignee_name || '—' }}</span>
                  <span v-if="task.due_date" class="num">Tenggate {{ formatDateId(task.due_date) }}</span>
                  <span v-if="task.notes">{{ task.notes }}</span>
                </div>
              </div>
            </li>
          </ol>
        </template>

        <!-- Tambah tugas (admin) -->
        <form v-if="auth.admin" class="mt-5 border-t border-rule pt-4" @submit.prevent="addTask">
          <p class="eyebrow mb-3">Tugase apa maning?</p>
          <div class="grid items-end gap-x-5 gap-y-3 sm:grid-cols-2 lg:grid-cols-12">
            <label class="sm:col-span-2 lg:col-span-4">
              <span class="field-label">Judul tugas</span>
              <input v-model="taskForm.title" required placeholder="mis. Desain feed" class="input" />
            </label>
            <label class="lg:col-span-3">
              <span class="field-label">Sing tanggung jawab</span>
              <input v-model="taskForm.assignee_name" placeholder="Tulis jenenge nang kene" class="input" />
            </label>
            <label class="lg:col-span-2">
              <span class="field-label">Tenggate</span>
              <input v-model="taskForm.due_date" type="date" class="input" />
            </label>
            <div class="lg:col-span-3">
              <button type="submit" class="btn btn-primary w-full">Tambah tugas</button>
            </div>
          </div>
        </form>
      </section>

      <!-- Riwayat update -->
      <section data-appear class="ledger pt-4">
        <div class="flex items-baseline justify-between gap-4">
          <div>
            <p class="eyebrow">Catetane</p>
            <h2 class="section-title mt-1">Ceritane progres</h2>
          </div>
          <span class="num text-[11px] text-muted">{{ updates.length }} catetan</span>
        </div>

        <form
          v-if="auth.admin"
          class="mt-4 flex flex-wrap items-end gap-3 border-b border-rule pb-4"
          @submit.prevent="addUpdate"
        >
          <label class="min-w-60 flex-1">
            <span class="field-label">Tulis update</span>
            <textarea
              v-model="updateForm.content"
              required
              rows="2"
              placeholder="Dina kiye wis ngapa bae? Tulis nang kene..."
              class="input"
            ></textarea>
          </label>
          <label class="w-28">
            <span class="field-label">Progres anyar (%)</span>
            <input v-model="updateForm.progress" type="number" min="0" max="100" class="input" />
          </label>
          <button type="submit" class="btn btn-primary">Cathet bae</button>
        </form>

        <p v-if="updates.length === 0" class="mt-4 text-sm text-muted">Urung ana catetan update.</p>
        <ul v-else ref="updatesRef" class="mt-2">
          <li
            v-for="u in updates"
            :key="u.id"
            data-row
            class="grid gap-x-6 gap-y-1 border-b border-rule py-4 sm:grid-cols-[11rem_1fr]"
          >
            <div>
              <div class="text-xs font-medium text-ink">{{ memberName(u.user_id) }}</div>
              <div class="num mt-1 text-[10px] leading-relaxed text-muted">
                {{ new Date(u.created_at).toLocaleString('id-ID') }}
              </div>
              <div v-if="u.progress_snapshot !== null" class="eyebrow eyebrow-navy mt-1">
                Progres {{ u.progress_snapshot }}%
              </div>
            </div>
            <p class="whitespace-pre-line text-sm leading-relaxed text-ink-soft">{{ u.content }}</p>
          </li>
        </ul>
      </section>
    </template>
  </div>
</template>
