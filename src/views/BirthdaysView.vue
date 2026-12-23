<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useAuthStore } from '@/stores/auth'
import {
  listBirthdayTasks,
  generateBirthdayTasks,
  updateBirthdayTask,
  deleteBirthdayTask,
  listUpcomingBirthdays,
  type BirthdayTaskWithProfile,
} from '@/lib/services/birthdays'
import { listProfiles } from '@/lib/services/profiles'
import { BIRTHDAY_TRANSITIONS } from '@/lib/domain/workflow'
import { formatDateId, wibToday } from '@/lib/domain/dates'
import { BIRTHDAY_STATUS_LABEL } from '@/lib/labels'
import { errorMessage } from '@/lib/ui'
import type { BirthdayTaskStatus, Profile } from '@/lib/types'
import type { UpcomingBirthday } from '@/lib/domain/assignments'

const auth = useAuthStore()
const today = wibToday()
const year = ref(Number(today.slice(0, 4)))
const loading = ref(true)
const error = ref('')
const message = ref('')

const tasks = ref<BirthdayTaskWithProfile[]>([])
const members = ref<Profile[]>([])
const upcoming = ref<UpcomingBirthday[]>([])

function statusOptions(current: BirthdayTaskStatus): BirthdayTaskStatus[] {
  return [...new Set([current, ...BIRTHDAY_TRANSITIONS[current]])]
}

function canEditRow(row: BirthdayTaskWithProfile): boolean {
  return auth.admin || row.assignee_id === auth.profile?.id
}

async function loadTasks() {
  tasks.value = await listBirthdayTasks(year.value)
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const [, m, u] = await Promise.all([loadTasks(), listProfiles(false), listUpcomingBirthdays(today, 30)])
    members.value = m
    upcoming.value = u
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}

watch(year, async () => {
  error.value = ''
  try {
    await loadTasks()
  } catch (e) {
    error.value = errorMessage(e)
  }
})

async function run(action: () => Promise<void>, successMessage?: string) {
  error.value = ''
  message.value = ''
  try {
    await action()
    if (successMessage) message.value = successMessage
  } catch (e) {
    error.value = errorMessage(e)
  }
}

function generate() {
  return run(async () => {
    const res = await generateBirthdayTasks(year.value)
    message.value = `${res.created} tugas ulang tahun dibuat untuk tahun ${year.value}.`
    await loadTasks()
  })
}

function saveTask(row: BirthdayTaskWithProfile) {
  return run(async () => {
    await updateBirthdayTask(row.id, {
      ...(auth.admin ? { assignee_id: row.assignee_id || null } : {}),
      status: row.status,
      asset_link: row.asset_link || null,
      notes: row.notes || null,
    })
    await loadTasks()
  }, 'Tugas ulang tahun diperbarui.')
}

function removeTask(id: string) {
  if (!confirm('Hapus tugas ulang tahun ini?')) return
  return run(async () => {
    await deleteBirthdayTask(id)
    await loadTasks()
  }, 'Tugas ulang tahun dihapus.')
}

onMounted(load)
</script>

<template>
  <div class="space-y-6">
    <h1 class="text-xl font-semibold">Ulang Tahun Anggota</h1>

    <p v-if="error" class="rounded border border-red-300 bg-red-50 p-2 text-sm text-red-700">{{ error }}</p>
    <p v-if="message" class="rounded border border-green-300 bg-green-50 p-2 text-sm text-green-700">{{ message }}</p>

    <section class="space-y-2 rounded border bg-white p-4">
      <h2 class="font-semibold">Ulang tahun 30 hari ke depan</h2>
      <p v-if="upcoming.length === 0" class="text-sm text-gray-500">Tidak ada ulang tahun dalam 30 hari ke depan.</p>
      <ul v-else class="space-y-1 text-sm">
        <li v-for="b in upcoming" :key="b.profileId" class="flex justify-between gap-2">
          <span>{{ b.name }} — {{ b.age }} tahun</span>
          <span :class="b.days_until === 0 ? 'font-semibold text-green-700' : 'text-gray-500'">
            {{ formatDateId(b.next_date) }} ({{ b.days_until === 0 ? 'Hari ini' : `${b.days_until} hari lagi` }})
          </span>
        </li>
      </ul>
    </section>

    <section class="space-y-3 rounded border bg-white p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="font-semibold">Penugasan ucapan tahun {{ year }}</h2>
        <div class="flex items-center gap-2 text-sm">
          <label>Tahun <input v-model.number="year" type="number" min="2000" max="2100" class="ml-1 w-24 rounded border px-2 py-1" /></label>
          <button v-if="auth.admin" type="button" class="rounded border px-2 py-1" @click="generate">Generate tugas</button>
        </div>
      </div>

      <p v-if="loading" class="text-sm text-gray-500">Memuat...</p>
      <p v-else-if="tasks.length === 0" class="text-sm text-gray-500">
        Belum ada tugas ulang tahun untuk tahun {{ year }}. Pastikan anggota punya tanggal lahir, lalu tekan "Generate tugas".
      </p>
      <div v-else class="space-y-3">
        <div v-for="row in tasks" :key="row.id" class="space-y-2 rounded border p-3 text-sm">
          <div class="flex flex-wrap items-baseline justify-between gap-2">
            <div class="font-medium">
              🎂 {{ row.birthday_user?.name ?? 'Anggota' }}
              <span class="text-xs text-gray-500">
                · lahir {{ row.birthday_user?.birth_date ? formatDateId(row.birthday_user.birth_date) : '-' }}
              </span>
            </div>
            <span class="text-xs text-gray-500">{{ BIRTHDAY_STATUS_LABEL[row.status] }}</span>
          </div>

          <div v-if="canEditRow(row)" class="flex flex-wrap items-end gap-3">
            <label v-if="auth.admin">Penanggung jawab
              <select v-model="row.assignee_id" class="ml-1 rounded border px-2 py-1">
                <option :value="null">-</option>
                <option v-for="m in members" :key="m.id" :value="m.id">{{ m.name }}</option>
              </select>
            </label>
            <label>Status
              <select v-model="row.status" class="ml-1 rounded border px-2 py-1">
                <option v-for="s in statusOptions(row.status)" :key="s" :value="s">{{ BIRTHDAY_STATUS_LABEL[s] }}</option>
              </select>
            </label>
            <input v-model="row.asset_link" placeholder="Tautan aset/ucapan" class="flex-1 rounded border px-2 py-1" />
            <input v-model="row.notes" placeholder="Catatan" class="flex-1 rounded border px-2 py-1" />
            <button type="button" class="rounded bg-gray-900 px-3 py-1 text-white" @click="saveTask(row)">Simpan</button>
            <button v-if="auth.admin" type="button" class="rounded border border-red-300 px-2 py-1 text-xs text-red-700" @click="removeTask(row.id)">Hapus</button>
          </div>
          <div v-else class="text-xs text-gray-500">
            Penanggung jawab: {{ members.find((m) => m.id === row.assignee_id)?.name ?? '-' }}
            <span v-if="row.asset_link"> · Aset: <a :href="row.asset_link" target="_blank" rel="noopener" class="underline">{{ row.asset_link }}</a></span>
            <span v-if="row.notes"> · Catatan: {{ row.notes }}</span>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
