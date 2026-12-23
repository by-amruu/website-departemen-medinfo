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
import { listProfiles, importMembersCsv, type ImportApiResult } from '@/lib/services/profiles'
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

const csvText = ref('')
const csvFileName = ref('')
const defaultPassword = ref('')
const importBusy = ref(false)
const importResult = ref<ImportApiResult | null>(null)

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

function onFileChange(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file) return
  csvFileName.value = file.name
  const reader = new FileReader()
  reader.onload = () => {
    csvText.value = String(reader.result ?? '')
  }
  reader.readAsText(file)
}

function doImport() {
  error.value = ''
  message.value = ''
  importResult.value = null
  if (!csvText.value.trim()) {
    error.value = 'Tempel data CSV atau pilih file terlebih dahulu.'
    return
  }
  importBusy.value = true
  importMembersCsv(csvText.value, defaultPassword.value || undefined)
    .then(async (res) => {
      importResult.value = res
      message.value = `Impor selesai: ${res.created} dibuat, ${res.failed} gagal.`
      await load()
    })
    .catch((e) => {
      error.value = errorMessage(e)
    })
    .finally(() => {
      importBusy.value = false
    })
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

    <section class="space-y-3 rounded border bg-white p-4 text-sm">
      <h2 class="font-semibold">Impor data anggota &amp; ulang tahun dari CSV/Excel</h2>
      <p class="text-xs text-gray-600">
        Impor ini sekaligus membuat akun login untuk anggota baru dan mengisi tanggal lahirnya agar masuk daftar ulang tahun.
        Header yang dikenali: <code>nama</code>, <code>email</code> (wajib), <code>no_wa</code>, <code>tanggal_lahir</code>, <code>role</code>.
        Role: Presma / Wapresma / Kadep / Anggota Medinfo. Tanggal lahir: YYYY-MM-DD atau DD/MM/YYYY. Pemisah koma atau titik koma.
      </p>
      <div class="flex flex-wrap items-end gap-3">
        <label>Pilih file CSV
          <input type="file" accept=".csv,.txt,text/csv" class="ml-1" @change="onFileChange" />
        </label>
        <span v-if="csvFileName" class="text-xs text-gray-500">{{ csvFileName }}</span>
        <label>Kata sandi default (opsional, min 8)
          <input v-model="defaultPassword" class="ml-1 rounded border px-2 py-1" />
        </label>
      </div>
      <textarea
        v-model="csvText"
        rows="6"
        placeholder="nama,email,no_wa,tanggal_lahir,role&#10;Budi Santoso,budi@example.com,081234567890,2001-08-17,Anggota Medinfo"
        class="w-full rounded border px-2 py-1 font-mono text-xs"
      />
      <button type="button" :disabled="importBusy" class="rounded bg-gray-900 px-3 py-1 text-white disabled:opacity-50" @click="doImport">
        {{ importBusy ? 'Mengimpor...' : 'Impor anggota' }}
      </button>

      <div v-if="importResult" class="space-y-2">
        <p class="font-medium">Dibuat: {{ importResult.created }} · Gagal: {{ importResult.failed }}</p>
        <div v-if="importResult.credentials.length > 0" class="overflow-x-auto rounded border">
          <table class="w-full text-left text-xs">
            <thead class="border-b bg-gray-50">
              <tr>
                <th class="px-2 py-1">Baris</th>
                <th class="px-2 py-1">Nama</th>
                <th class="px-2 py-1">Email</th>
                <th class="px-2 py-1">Role</th>
                <th class="px-2 py-1">Kata sandi sementara</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="c in importResult.credentials" :key="c.email" class="border-b last:border-b-0">
                <td class="px-2 py-1">{{ c.row }}</td>
                <td class="px-2 py-1">{{ c.name }}</td>
                <td class="px-2 py-1">{{ c.email }}</td>
                <td class="px-2 py-1">{{ c.role }}</td>
                <td class="px-2 py-1 font-mono">{{ c.password }}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p class="text-xs text-amber-700">Catat/bagikan kata sandi sementara sekarang — hanya ditampilkan sekali.</p>
        <ul v-if="importResult.failures.length > 0" class="list-inside list-disc text-xs text-red-700">
          <li v-for="f in importResult.failures" :key="`${f.row}-${f.message}`">Baris {{ f.row }}: {{ f.message }}</li>
        </ul>
      </div>
    </section>
  </div>
</template>
