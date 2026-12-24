<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { listProjects, listTasks, updateTask } from '@/lib/services/projects'
import { listBemMembers } from '@/lib/services/bemMembers'
import { formatDateId, formatDayMonthId, wibToday } from '@/lib/domain/dates'
import { upcomingBemBirthdays } from '@/lib/domain/bemBirthdays'
import { buildDashboardNotifications } from '@/lib/domain/dashboardNotifications'
import { PROJECT_TYPE_LABEL, TASK_STATUS_LABEL } from '@/lib/labels'
import { errorMessage } from '@/lib/ui'
import { toastError, toastSuccess } from '@/lib/toast'
import { canTransitionTask } from '@/lib/domain/workflow'
import type { Project, ProjectTask, BemMember } from '@/lib/types'

const auth = useAuthStore()
const today = wibToday()
const loading = ref(true)
const loadError = ref('')
const showNotif = ref(false)

const projects = ref<Project[]>([])
const tasks = ref<ProjectTask[]>([])
const members = ref<BemMember[]>([])

const activeStatuses = ['PERENCANAAN', 'BERJALAN', 'REVIEW', 'DITUNDA']
const activeProjects = computed(() => projects.value.filter((p) => activeStatuses.includes(p.status)))
const upcomingDeadlines = computed(() =>
  projects.value
    .filter((p) => p.end_date && p.end_date >= today && activeStatuses.includes(p.status))
    .sort((a, b) => (a.end_date! < b.end_date! ? -1 : 1))
    .slice(0, 5),
)
const activeTasks = computed(() =>
  tasks.value
    .filter((t) => t.status !== 'SELESAI')
    .sort(
      (a, b) =>
        (a.due_date ?? '9999').localeCompare(b.due_date ?? '9999') ||
        a.title.localeCompare(b.title, 'id'),
    ),
)
const upcomingBirthdays = computed(() => upcomingBemBirthdays(members.value, today, 30))
const notifications = computed(() =>
  buildDashboardNotifications({
    today,
    isAdmin: auth.admin,
    projects: projects.value,
    tasks: tasks.value,
    members: members.value,
  }),
)

function projectTitle(projectId: string): string {
  return projects.value.find((p) => p.id === projectId)?.title ?? 'Proker'
}

async function load() {
  loading.value = true
  loadError.value = ''
  try {
    const [p, t, m] = await Promise.all([listProjects(), listTasks(), listBemMembers()])
    projects.value = p
    tasks.value = t
    members.value = m
  } catch (e) {
    loadError.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}

async function completeTask(task: ProjectTask) {
  try {
    if (!canTransitionTask(task.status, 'SELESAI')) throw new Error('Status tugas tidak dapat langsung diselesaikan')
    await updateTask(task.id, { status: 'SELESAI' })
    toastSuccess(`Tugas "${task.title}" ditandai selesai.`)
    await load()
  } catch (e) {
    toastError(errorMessage(e))
  }
}

onMounted(load)
</script>

<template>
  <div class="space-y-6">
    <div class="flex items-start justify-between gap-4">
      <div>
        <h1 class="text-xl font-semibold">Dashboard</h1>
        <p class="text-sm text-gray-600">Halo {{ auth.profile?.name }}, hari ini {{ formatDateId(today) }}.</p>
      </div>

      <!-- Blok notifikasi: ikon bulat kecil di kanan + jumlah notifikasi -->
      <div class="relative flex shrink-0 flex-col items-center">
        <button
          type="button"
          class="relative flex h-10 w-10 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-700 shadow-sm transition hover:bg-gray-50"
          :aria-expanded="showNotif"
          aria-label="Buka notifikasi hari ini"
          @click="showNotif = !showNotif"
        >
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="h-5 w-5" aria-hidden="true">
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              d="M14.857 17.082a23.848 23.848 0 0 0 5.454-1.31A8.967 8.967 0 0 1 18 9.75V9A6 6 0 0 0 6 9v.75a8.967 8.967 0 0 1-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 0 1-5.714 0m5.714 0a3 3 0 1 1-5.714 0"
            />
          </svg>
          <span
            v-if="notifications.length > 0"
            class="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-semibold leading-none text-white"
          >
            {{ notifications.length }}
          </span>
        </button>
        <span class="mt-1 whitespace-nowrap text-[11px]" :class="notifications.length > 0 ? 'font-medium text-gray-700' : 'text-gray-500'">
          {{ notifications.length }} notifikasi
        </span>

        <div v-if="showNotif" class="fixed inset-0 z-20" aria-hidden="true" @click="showNotif = false" />
        <div
          v-if="showNotif"
          class="absolute right-0 top-full z-30 mt-2 w-80 max-w-[calc(100vw-2rem)] rounded-xl border bg-white p-3 text-left shadow-lg"
          role="dialog"
          aria-label="Notifikasi hari ini"
        >
          <div class="mb-2 flex items-center justify-between">
            <h2 class="text-sm font-semibold">Notifikasi hari ini</h2>
            <button type="button" class="text-xs text-gray-500 hover:underline" @click="showNotif = false">Tutup</button>
          </div>
          <p v-if="notifications.length === 0" class="text-sm text-gray-500">Tidak ada notifikasi untuk hari ini.</p>
          <ul v-else class="space-y-2 text-sm">
            <li v-for="n in notifications" :key="n.key">
              <RouterLink :to="n.href" class="block rounded-lg border p-2 hover:bg-gray-50" @click="showNotif = false">
                <span
                  class="mr-1.5 inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold"
                  :class="n.days_before === 0 ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-800'"
                >
                  {{ n.days_before === 0 ? 'Hari ini' : `H-${n.days_before}` }}
                </span>
                <span class="text-gray-800">{{ n.title }}</span>
                <span class="mt-0.5 block text-xs text-gray-500">{{ formatDateId(n.due_date) }}</span>
              </RouterLink>
            </li>
          </ul>
        </div>
      </div>
    </div>

    <p v-if="loadError" class="rounded border border-red-300 bg-red-50 p-2 text-sm text-red-700">{{ loadError }}</p>

    <div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      <div class="rounded border bg-white p-3">
        <div class="text-xs text-gray-500">Proker aktif</div>
        <div class="text-2xl font-semibold">{{ activeProjects.length }}</div>
      </div>
      <div class="rounded border bg-white p-3">
        <div class="text-xs text-gray-500">Tugas aktif</div>
        <div class="text-2xl font-semibold">{{ activeTasks.length }}</div>
      </div>
      <div class="rounded border bg-white p-3">
        <div class="text-xs text-gray-500">Ulang tahun 30 hari</div>
        <div class="text-2xl font-semibold">{{ upcomingBirthdays.length }}</div>
      </div>
      <div class="rounded border bg-white p-3">
        <div class="text-xs text-gray-500">Notifikasi hari ini</div>
        <div class="text-2xl font-semibold">{{ notifications.length }}</div>
      </div>
    </div>

    <p v-if="loading" class="text-sm text-gray-500">Memuat data...</p>

    <div v-else class="grid gap-4 lg:grid-cols-2">
      <section class="rounded border bg-white p-4">
        <h2 class="mb-2 font-semibold">Tugas aktif</h2>
        <p v-if="activeTasks.length === 0" class="text-sm text-gray-500">Tidak ada tugas aktif.</p>
        <ul v-else class="space-y-2">
          <li v-for="t in activeTasks" :key="t.id" class="flex items-start justify-between gap-2 text-sm">
            <div>
              <div class="font-medium">
                <RouterLink :to="`/proker/${t.project_id}`" class="hover:underline">{{ t.title }}</RouterLink>
              </div>
              <div class="text-xs text-gray-500">
                {{ projectTitle(t.project_id) }} ·
                {{ t.assignee_name ? `Penanggung jawab: ${t.assignee_name}` : 'Belum ada penanggung jawab' }} ·
                {{ TASK_STATUS_LABEL[t.status] }}
                <span v-if="t.due_date" :class="t.due_date < today ? 'text-red-600' : ''">
                  · jatuh tempo {{ formatDateId(t.due_date) }}{{ t.due_date < today ? ' (terlambat)' : '' }}
                </span>
              </div>
            </div>
            <button
              v-if="auth.admin && canTransitionTask(t.status, 'SELESAI')"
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
        <h2 class="mb-2 font-semibold">Ulang tahun terdekat (30 hari)</h2>
        <p v-if="upcomingBirthdays.length === 0" class="text-sm text-gray-500">
          Tidak ada ulang tahun anggota BEM dalam 30 hari ke depan.
        </p>
        <ul v-else class="space-y-2 text-sm">
          <li v-for="b in upcomingBirthdays" :key="b.member.id" class="flex justify-between gap-2">
            <span>
              <span class="mr-1 text-xs text-gray-500">ke-{{ b.order }}</span>
              {{ b.member.full_name }}
            </span>
            <span class="text-xs" :class="b.days_until === 0 ? 'font-semibold text-green-700' : 'text-gray-500'">
              {{ formatDayMonthId(b.member.birth_month, b.member.birth_day) }} ·
              {{ b.days_until === 0 ? 'Hari ini!' : `${b.days_until} hari lagi` }}
            </span>
          </li>
        </ul>
      </section>

      <section class="rounded border bg-white p-4">
        <h2 class="mb-2 font-semibold">Notifikasi hari ini</h2>
        <p v-if="notifications.length === 0" class="text-sm text-gray-500">
          Tidak ada pengingat yang jatuh tempo hari ini.
        </p>
        <ul v-else class="space-y-2 text-sm">
          <li v-for="n in notifications" :key="n.key" class="flex items-start justify-between gap-2">
            <RouterLink :to="n.href" class="underline">{{ n.title }}</RouterLink>
            <span class="shrink-0 text-xs" :class="n.days_before === 0 ? 'font-semibold text-red-600' : 'text-gray-500'">
              {{ n.days_before === 0 ? 'Hari ini' : `H-${n.days_before}` }}
            </span>
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>
