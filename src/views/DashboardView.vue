<script setup lang="ts">
import { onMounted, ref, computed } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { listProjects } from '@/lib/services/projects'
import { listTasks } from '@/lib/services/projects'
import { listContentAssignments, type ContentAssignmentWithDay } from '@/lib/services/importantDays'
import { listUpcomingBirthdays } from '@/lib/services/birthdays'
import { wibToday, formatDateId } from '@/lib/domain/dates'
import { PROJECT_TYPE_LABEL, CONTENT_STATUS_LABEL, TASK_STATUS_LABEL } from '@/lib/labels'
import { errorMessage } from '@/lib/ui'
import { canTransitionTask } from '@/lib/domain/workflow'
import { updateTask } from '@/lib/services/projects'
import type { Project, ProjectTask } from '@/lib/types'
import type { UpcomingBirthday } from '@/lib/domain/assignments'

const auth = useAuthStore()
const today = wibToday()
const loading = ref(true)
const error = ref('')
const message = ref('')

const projects = ref<Project[]>([])
const tasks = ref<ProjectTask[]>([])
const content = ref<ContentAssignmentWithDay[]>([])
const birthdays = ref<UpcomingBirthday[]>([])

const activeStatuses = ['PERENCANAAN', 'BERJALAN', 'REVIEW', 'DITUNDA']
const activeProjects = computed(() => projects.value.filter((p) => activeStatuses.includes(p.status)))
const upcomingDeadlines = computed(() =>
  projects.value
    .filter((p) => p.end_date && p.end_date >= today && activeStatuses.includes(p.status))
    .sort((a, b) => (a.end_date! < b.end_date! ? -1 : 1))
    .slice(0, 5),
)
const myTasks = computed(() =>
  tasks.value
    .filter((t) => t.assignee_id === auth.profile?.id && t.status !== 'SELESAI')
    .sort((a, b) => (a.due_date ?? '9999').localeCompare(b.due_date ?? '9999')),
)
const upcomingContent = computed(() =>
  content.value
    .filter((c) => c.status !== 'TERPOSTING' && (c.design_deadline ?? c.post_date ?? '') >= today)
    .sort((a, b) => (a.design_deadline ?? a.post_date ?? '').localeCompare(b.design_deadline ?? b.post_date ?? ''))
    .slice(0, 5),
)

async function load() {
  loading.value = true
  error.value = ''
  try {
    const [p, t, c, b] = await Promise.all([
      listProjects(),
      listTasks(),
      listContentAssignments(new Date().getFullYear()),
      listUpcomingBirthdays(today, 30),
    ])
    projects.value = p
    tasks.value = t
    content.value = c
    birthdays.value = b
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}

async function completeTask(task: ProjectTask) {
  message.value = ''
  error.value = ''
  try {
    if (!canTransitionTask(task.status, 'SELESAI')) throw new Error('Status tugas tidak dapat langsung diselesaikan')
    await updateTask(task.id, { status: 'SELESAI' })
    message.value = `Tugas "${task.title}" ditandai selesai.`
    await load()
  } catch (e) {
    error.value = errorMessage(e)
  }
}

onMounted(load)
</script>

<template>
  <div class="space-y-6">
    <div>
      <h1 class="text-xl font-semibold">Dashboard</h1>
      <p class="text-sm text-gray-600">Halo {{ auth.profile?.name }}, hari ini {{ formatDateId(today) }}.</p>
    </div>

    <p v-if="error" class="rounded border border-red-300 bg-red-50 p-2 text-sm text-red-700">{{ error }}</p>
    <p v-if="message" class="rounded border border-green-300 bg-green-50 p-2 text-sm text-green-700">{{ message }}</p>

    <div class="grid gap-3 sm:grid-cols-4">
      <div class="rounded border bg-white p-3">
        <div class="text-xs text-gray-500">Proker aktif</div>
        <div class="text-2xl font-semibold">{{ activeProjects.length }}</div>
      </div>
      <div class="rounded border bg-white p-3">
        <div class="text-xs text-gray-500">Tugas saya</div>
        <div class="text-2xl font-semibold">{{ myTasks.length }}</div>
      </div>
      <div class="rounded border bg-white p-3">
        <div class="text-xs text-gray-500">Konten mendatang</div>
        <div class="text-2xl font-semibold">{{ upcomingContent.length }}</div>
      </div>
      <div class="rounded border bg-white p-3">
        <div class="text-xs text-gray-500">Ulang tahun 30 hari</div>
        <div class="text-2xl font-semibold">{{ birthdays.length }}</div>
      </div>
    </div>

    <p v-if="loading" class="text-sm text-gray-500">Memuat data...</p>

    <div v-else class="grid gap-4 lg:grid-cols-2">
      <section class="rounded border bg-white p-4">
        <h2 class="mb-2 font-semibold">Tugas saya</h2>
        <p v-if="myTasks.length === 0" class="text-sm text-gray-500">Tidak ada tugas aktif.</p>
        <ul v-else class="space-y-2">
          <li v-for="t in myTasks" :key="t.id" class="flex items-start justify-between gap-2 text-sm">
            <div>
              <div class="font-medium">{{ t.title }}</div>
              <div class="text-xs text-gray-500">
                {{ TASK_STATUS_LABEL[t.status] }}
                <span v-if="t.due_date" :class="t.due_date < today ? 'text-red-600' : ''">
                  · jatuh tempo {{ formatDateId(t.due_date) }}{{ t.due_date < today ? ' (terlambat)' : '' }}
                </span>
              </div>
            </div>
            <button
              v-if="canTransitionTask(t.status, 'SELESAI')"
              class="shrink-0 rounded border px-2 py-1 text-xs"
              @click="completeTask(t)"
            >
              Tandai selesai
            </button>
          </li>
        </ul>
      </section>

      <section class="rounded border bg-white p-4">
        <h2 class="mb-2 font-semibold">Deadline proker terdekat</h2>
        <p v-if="upcomingDeadlines.length === 0" class="text-sm text-gray-500">Belum ada deadline mendatang.</p>
        <ul v-else class="space-y-2 text-sm">
          <li v-for="p in upcomingDeadlines" :key="p.id" class="flex justify-between gap-2">
            <RouterLink :to="`/proker/${p.id}`" class="underline">{{ p.title }}</RouterLink>
            <span class="text-xs text-gray-500">{{ PROJECT_TYPE_LABEL[p.type] }} · {{ formatDateId(p.end_date!) }}</span>
          </li>
        </ul>
      </section>

      <section class="rounded border bg-white p-4">
        <h2 class="mb-2 font-semibold">Konten hari besar mendatang ({{ new Date().getFullYear() }})</h2>
        <p v-if="upcomingContent.length === 0" class="text-sm text-gray-500">Belum ada penugasan konten mendatang.</p>
        <ul v-else class="space-y-2 text-sm">
          <li v-for="c in upcomingContent" :key="c.id" class="flex justify-between gap-2">
            <span>
              <RouterLink to="/kalender" class="underline">{{ c.important_days?.name ?? 'Hari besar' }}</RouterLink>
              <span class="text-xs text-gray-500"> · {{ CONTENT_STATUS_LABEL[c.status] }}</span>
            </span>
            <span class="text-xs text-gray-500">{{ formatDateId(c.design_deadline ?? c.post_date ?? today) }}</span>
          </li>
        </ul>
      </section>

      <section class="rounded border bg-white p-4">
        <h2 class="mb-2 font-semibold">Ulang tahun terdekat</h2>
        <p v-if="birthdays.length === 0" class="text-sm text-gray-500">Tidak ada ulang tahun dalam 30 hari ke depan.</p>
        <ul v-else class="space-y-2 text-sm">
          <li v-for="b in birthdays" :key="b.profileId" class="flex justify-between gap-2">
            <span>{{ b.name }} ({{ b.age }} tahun)</span>
            <span class="text-xs" :class="b.days_until === 0 ? 'font-semibold text-green-700' : 'text-gray-500'">
              {{ b.days_until === 0 ? 'Hari ini!' : `${formatDateId(b.next_date)} · ${b.days_until} hari lagi` }}
            </span>
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>
