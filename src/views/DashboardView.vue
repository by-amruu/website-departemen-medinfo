<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { listProjects, listTasks } from '@/lib/services/projects'
import { listBemMembers } from '@/lib/services/bemMembers'
import { formatDateId, formatDayMonthId, wibToday } from '@/lib/domain/dates'
import { upcomingBemBirthdays } from '@/lib/domain/bemBirthdays'
import { buildDashboardNotifications } from '@/lib/domain/dashboardNotifications'
import { PROJECT_TYPE_LABEL } from '@/lib/labels'
import { errorMessage } from '@/lib/ui'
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

onMounted(load)
</script>

<template>
  <div class="space-y-8">
    <!-- Kepala halaman -->
    <div class="flex items-start justify-between gap-6">
      <div>
        <p class="eyebrow">Dasbor · {{ formatDateId(today) }} WIB</p>
        <h1 class="page-title mt-2">Dashboard</h1>
        <p class="lede mt-2">Halo {{ auth.profile?.name }}. Ringkasan proker, tenggat, dan ulang tahun BEM hari ini.</p>
      </div>

      <!-- Lonceng notifikasi -->
      <div class="relative flex shrink-0 flex-col items-center">
        <button
          type="button"
          class="relative flex h-11 w-11 items-center justify-center border border-ink bg-paper text-ink transition-colors hover:bg-navy hover:text-white"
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
            class="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center bg-navy px-1 font-mono text-[10px] font-semibold leading-none text-white"
          >
            {{ notifications.length }}
          </span>
        </button>
        <span class="num mt-1.5 whitespace-nowrap text-[10px]" :class="notifications.length > 0 ? 'text-ink' : 'text-muted'">
          {{ notifications.length }} notifikasi
        </span>

        <div v-if="showNotif" class="fixed inset-0 z-20" aria-hidden="true" @click="showNotif = false" />
        <div
          v-if="showNotif"
          class="absolute right-0 top-full z-30 mt-3 w-80 max-w-[calc(100vw-2.5rem)] border border-ink bg-paper text-left"
          role="dialog"
          aria-label="Notifikasi hari ini"
        >
          <div class="flex items-center justify-between border-b border-rule px-4 py-3">
            <h2 class="eyebrow">Notifikasi hari ini</h2>
            <button type="button" class="eyebrow hover:text-ink" @click="showNotif = false">Tutup</button>
          </div>
          <p v-if="notifications.length === 0" class="px-4 py-4 text-sm text-muted">
            Tidak ada notifikasi untuk hari ini.
          </p>
          <ul v-else class="max-h-96 divide-y divide-rule overflow-y-auto">
            <li v-for="n in notifications" :key="n.key">
              <RouterLink :to="n.href" class="block px-4 py-3 transition-colors hover:bg-white" @click="showNotif = false">
                <span class="num text-[11px] font-medium" :class="n.days_before === 0 ? 'text-alert' : 'text-navy'">
                  {{ n.days_before === 0 ? 'Hari ini' : `H-${n.days_before}` }}
                </span>
                <span class="mt-0.5 block text-sm leading-snug text-ink">{{ n.title }}</span>
                <span class="num mt-1 block text-[11px] text-muted">{{ formatDateId(n.due_date) }}</span>
              </RouterLink>
            </li>
          </ul>
        </div>
      </div>
    </div>

    <p v-if="loadError" class="notice-error">{{ loadError }}</p>

    <!-- Strip metrik -->
    <div class="grid border-y border-ink sm:grid-cols-3">
      <div class="flex items-baseline gap-4 border-b border-rule py-4 sm:block sm:border-b-0 sm:border-l sm:border-rule sm:px-6 sm:py-5 sm:first:border-l-0 sm:first:pl-0 sm:last:pr-0">
        <span class="text-4xl font-semibold tracking-[-0.04em] tabular-nums sm:text-5xl">{{ activeProjects.length }}</span>
        <span class="eyebrow sm:mt-2 sm:block">Proker aktif</span>
      </div>
      <div class="flex items-baseline gap-4 border-b border-rule py-4 sm:block sm:border-b-0 sm:border-l sm:border-rule sm:px-6 sm:py-5 sm:first:border-l-0 sm:first:pl-0 sm:last:pr-0">
        <span class="text-4xl font-semibold tracking-[-0.04em] tabular-nums sm:text-5xl">{{ upcomingBirthdays.length }}</span>
        <span class="eyebrow sm:mt-2 sm:block">Ulang tahun 30 hari</span>
      </div>
      <div class="flex items-baseline gap-4 py-4 sm:block sm:border-l sm:border-rule sm:px-6 sm:py-5 sm:first:border-l-0 sm:first:pl-0 sm:last:pr-0">
        <span class="text-4xl font-semibold tracking-[-0.04em] tabular-nums sm:text-5xl">{{ notifications.length }}</span>
        <span class="eyebrow sm:mt-2 sm:block">Notifikasi hari ini</span>
      </div>
    </div>

    <p v-if="loading" class="eyebrow">Memuat data...</p>

    <div v-else class="grid gap-x-10 gap-y-10 lg:grid-cols-12">
      <!-- Deadline proker -->
      <section class="ledger pt-4 lg:col-span-7">
        <div class="flex items-baseline justify-between gap-4">
          <div>
            <p class="eyebrow">Tenggat</p>
            <h2 class="section-title mt-1">Deadline proker terdekat</h2>
          </div>
          <RouterLink to="/proker" class="eyebrow whitespace-nowrap transition-colors hover:text-navy">Semua proker</RouterLink>
        </div>
        <p v-if="upcomingDeadlines.length === 0" class="mt-4 text-sm text-muted">Belum ada deadline mendatang.</p>
        <ul v-else class="mt-4">
          <li
            v-for="p in upcomingDeadlines"
            :key="p.id"
            class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-rule py-3"
          >
            <RouterLink :to="`/proker/${p.id}`" class="link link-strong min-w-0">{{ p.title }}</RouterLink>
            <span class="num text-[11px] text-muted">
              {{ PROJECT_TYPE_LABEL[p.type] }} · {{ formatDateId(p.end_date!) }}
            </span>
          </li>
        </ul>
      </section>

      <!-- Ulang tahun -->
      <section class="ledger pt-4 lg:col-span-5">
        <div class="flex items-baseline justify-between gap-4">
          <div>
            <p class="eyebrow">30 hari ke depan</p>
            <h2 class="section-title mt-1">Ulang tahun terdekat</h2>
          </div>
          <RouterLink to="/ulang-tahun" class="eyebrow whitespace-nowrap transition-colors hover:text-navy">Semua</RouterLink>
        </div>
        <p v-if="upcomingBirthdays.length === 0" class="mt-4 text-sm text-muted">
          Tidak ada ulang tahun anggota BEM dalam 30 hari ke depan.
        </p>
        <ul v-else class="mt-4">
          <li
            v-for="b in upcomingBirthdays"
            :key="b.member.id"
            class="flex items-baseline gap-3 border-b border-rule py-3"
          >
            <span class="num w-11 shrink-0 text-[11px] text-navy">ke-{{ b.order }}</span>
            <div class="min-w-0 flex-1">
              <div class="truncate text-sm font-medium">{{ b.member.full_name }}</div>
              <div class="eyebrow mt-0.5">{{ formatDayMonthId(b.member.birth_month, b.member.birth_day) }}</div>
            </div>
            <span
              class="num shrink-0 text-[11px]"
              :class="b.days_until === 0 ? 'font-medium text-navy' : 'text-muted'"
            >
              {{ b.days_until === 0 ? 'Hari ini' : `${b.days_until} hari` }}
            </span>
          </li>
        </ul>
      </section>

      <!-- Notifikasi hari ini -->
      <section class="ledger pt-4 lg:col-span-12">
        <div class="flex items-baseline justify-between gap-4">
          <div>
            <p class="eyebrow">H-3 · H-1 · H-0</p>
            <h2 class="section-title mt-1">Notifikasi hari ini</h2>
          </div>
          <span class="num whitespace-nowrap text-[11px] text-muted">{{ notifications.length }} item</span>
        </div>
        <p v-if="notifications.length === 0" class="mt-4 text-sm text-muted">
          Tidak ada pengingat yang jatuh tempo hari ini.
        </p>
        <ul v-else class="mt-4 grid gap-x-10 sm:grid-cols-2">
          <li
            v-for="n in notifications"
            :key="n.key"
            class="flex items-baseline gap-3 border-b border-rule py-3"
          >
            <span
              class="num w-14 shrink-0 text-[11px] font-medium"
              :class="n.days_before === 0 ? 'text-alert' : 'text-navy'"
            >
              {{ n.days_before === 0 ? 'Hari ini' : `H-${n.days_before}` }}
            </span>
            <RouterLink :to="n.href" class="link min-w-0 flex-1 text-sm">{{ n.title }}</RouterLink>
            <span class="num hidden shrink-0 text-[11px] text-muted xl:inline">{{ formatDateId(n.due_date) }}</span>
          </li>
        </ul>
      </section>
    </div>
  </div>
</template>
