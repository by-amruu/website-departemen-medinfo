<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { useAuthStore } from '@/stores/auth'
import {
  listImportantDays,
  createImportantDay,
  deleteImportantDay,
  listContentAssignments,
  generateContentAssignments,
  updateContentAssignment,
  type ContentAssignmentWithDay,
} from '@/lib/services/importantDays'
import { listProfiles } from '@/lib/services/profiles'
import { CONTENT_TRANSITIONS } from '@/lib/domain/workflow'
import { formatDateId } from '@/lib/domain/dates'
import { CONTENT_STATUS_LABEL, DAY_CATEGORY_LABEL } from '@/lib/labels'
import { errorMessage } from '@/lib/ui'
import type { ContentStatus, DayCategory, ImportantDay, Profile } from '@/lib/types'

const auth = useAuthStore()
const year = ref(new Date().getFullYear())
const loading = ref(true)
const error = ref('')
const message = ref('')

const days = ref<ImportantDay[]>([])
const assignments = ref<ContentAssignmentWithDay[]>([])
const members = ref<Profile[]>([])

const dayForm = ref({
  name: '',
  month: 1,
  day: 1,
  category: 'NASIONAL' as DayCategory,
  description: '',
})

function statusOptions(current: ContentStatus): ContentStatus[] {
  return [...new Set([current, ...CONTENT_TRANSITIONS[current]])]
}

function canEditRow(row: ContentAssignmentWithDay): boolean {
  return auth.admin || row.assignee_id === auth.profile?.id
}

async function loadAssignments() {
  assignments.value = await listContentAssignments(year.value)
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const [d, m] = await Promise.all([listImportantDays(), listProfiles(false)])
    days.value = d
    members.value = m
    await loadAssignments()
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}

watch(year, async () => {
  error.value = ''
  try {
    await loadAssignments()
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

function addDay() {
  return run(async () => {
    await createImportantDay({
      name: dayForm.value.name,
      month: Number(dayForm.value.month),
      day: Number(dayForm.value.day),
      category: dayForm.value.category,
      description: dayForm.value.description || null,
    })
    dayForm.value = { name: '', month: 1, day: 1, category: 'NASIONAL', description: '' }
    days.value = await listImportantDays()
  }, 'Hari besar ditambahkan.')
}

function removeDay(id: string) {
  if (!confirm('Hapus hari besar ini? Penugasan konten terkait juga terhapus.')) return
  return run(async () => {
    await deleteImportantDay(id)
    days.value = await listImportantDays()
    await loadAssignments()
  }, 'Hari besar dihapus.')
}

function generate() {
  return run(async () => {
    const res = await generateContentAssignments(year.value)
    message.value = `${res.created} penugasan konten dibuat untuk tahun ${year.value}.`
    await loadAssignments()
  })
}

function saveAssignment(row: ContentAssignmentWithDay) {
  return run(async () => {
    if (auth.admin) {
      await updateContentAssignment(row.id, {
        assignee_id: row.assignee_id || null,
        design_deadline: row.design_deadline || null,
        post_date: row.post_date || null,
        status: row.status,
        asset_link: row.asset_link || null,
        ig_link: row.ig_link || null,
        notes: row.notes || null,
      })
    } else {
      await updateContentAssignment(row.id, {
        status: row.status,
        asset_link: row.asset_link || null,
        ig_link: row.ig_link || null,
        notes: row.notes || null,
      })
    }
    await loadAssignments()
  }, 'Penugasan konten diperbarui.')
}

onMounted(load)
</script>

<template>
  <div class="space-y-6">
    <h1 class="text-xl font-semibold">Kalender Hari Besar & Penugasan Konten</h1>

    <p v-if="error" class="rounded border border-red-300 bg-red-50 p-2 text-sm text-red-700">{{ error }}</p>
    <p v-if="message" class="rounded border border-green-300 bg-green-50 p-2 text-sm text-green-700">{{ message }}</p>

    <section class="space-y-3 rounded border bg-white p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h2 class="font-semibold">Penugasan konten tahun</h2>
        <div class="flex items-center gap-2 text-sm">
          <label>Tahun <input v-model.number="year" type="number" min="2000" max="2100" class="ml-1 w-24 rounded border px-2 py-1" /></label>
          <button v-if="auth.admin" type="button" class="rounded border px-2 py-1" @click="generate">Generate penugasan</button>
        </div>
      </div>

      <p v-if="loading" class="text-sm text-gray-500">Memuat...</p>
      <p v-else-if="assignments.length === 0" class="text-sm text-gray-500">
        Belum ada penugasan untuk tahun {{ year }}. Presma/Kadep bisa menekan "Generate penugasan" (atau tambahkan hari besar dulu).
      </p>
      <div v-else class="space-y-3">
        <div v-for="row in assignments" :key="row.id" class="space-y-2 rounded border p-3 text-sm">
          <div class="flex flex-wrap items-baseline justify-between gap-2">
            <div class="font-medium">
              {{ row.important_days?.name ?? 'Hari besar' }}
              <span class="text-xs text-gray-500">
                · {{ row.important_days ? DAY_CATEGORY_LABEL[row.important_days.category] : '' }} ·
                posting {{ row.post_date ? formatDateId(row.post_date) : '-' }}
              </span>
            </div>
            <span class="text-xs text-gray-500">{{ CONTENT_STATUS_LABEL[row.status] }}</span>
          </div>

          <div v-if="auth.admin" class="flex flex-wrap items-end gap-3">
            <label>Penanggung jawab
              <select v-model="row.assignee_id" class="ml-1 rounded border px-2 py-1">
                <option :value="null">-</option>
                <option v-for="m in members" :key="m.id" :value="m.id">{{ m.name }}</option>
              </select>
            </label>
            <label>Deadline desain <input v-model="row.design_deadline" type="date" class="ml-1 rounded border px-2 py-1" /></label>
            <label>Tanggal posting <input v-model="row.post_date" type="date" class="ml-1 rounded border px-2 py-1" /></label>
          </div>
          <div v-else class="text-xs text-gray-500">
            Penanggung jawab: {{ members.find((m) => m.id === row.assignee_id)?.name ?? '-' }}
            <span v-if="row.design_deadline"> · deadline desain {{ formatDateId(row.design_deadline) }}</span>
          </div>

          <template v-if="canEditRow(row)">
            <div class="flex flex-wrap items-end gap-3">
              <label>Status
                <select v-model="row.status" class="ml-1 rounded border px-2 py-1">
                  <option v-for="s in statusOptions(row.status)" :key="s" :value="s">{{ CONTENT_STATUS_LABEL[s] }}</option>
                </select>
              </label>
              <input v-model="row.asset_link" placeholder="Tautan aset desain (Canva/Figma/Drive)" class="flex-1 rounded border px-2 py-1" />
              <input v-model="row.ig_link" placeholder="Tautan posting Instagram" class="flex-1 rounded border px-2 py-1" />
              <input v-model="row.notes" placeholder="Catatan" class="flex-1 rounded border px-2 py-1" />
              <button type="button" class="rounded bg-gray-900 px-3 py-1 text-white" @click="saveAssignment(row)">Simpan</button>
            </div>
          </template>
          <div v-else class="text-xs text-gray-500">
            <span v-if="row.asset_link">Aset: <a :href="row.asset_link" target="_blank" rel="noopener" class="underline">{{ row.asset_link }}</a></span>
            <span v-if="row.ig_link"> · IG: <a :href="row.ig_link" target="_blank" rel="noopener" class="underline">{{ row.ig_link }}</a></span>
            <span v-if="row.notes"> · Catatan: {{ row.notes }}</span>
          </div>
        </div>
      </div>
    </section>

    <section class="space-y-3 rounded border bg-white p-4">
      <h2 class="font-semibold">Daftar hari besar</h2>
      <p v-if="days.length === 0" class="text-sm text-gray-500">Belum ada hari besar.</p>
      <ul v-else class="space-y-1 text-sm">
        <li v-for="d in days" :key="d.id" class="flex flex-wrap items-center justify-between gap-2 border-b py-1 last:border-b-0">
          <span>
            <span class="font-medium">{{ d.day }}/{{ d.month }}</span> — {{ d.name }}
            <span class="text-xs text-gray-500">({{ DAY_CATEGORY_LABEL[d.category] }})</span>
            <span v-if="!d.is_recurring" class="text-xs text-amber-600"> · tidak berulang</span>
            <span v-if="d.description" class="text-xs text-gray-500"> · {{ d.description }}</span>
          </span>
          <button v-if="auth.admin" type="button" class="rounded border border-red-300 px-2 py-1 text-xs text-red-700" @click="removeDay(d.id)">Hapus</button>
        </li>
      </ul>

      <form v-if="auth.admin" class="flex flex-wrap items-end gap-3 border-t pt-3 text-sm" @submit.prevent="addDay">
        <input v-model="dayForm.name" required placeholder="Nama hari besar" class="flex-1 rounded border px-2 py-1" />
        <label>Bulan <input v-model.number="dayForm.month" type="number" min="1" max="12" class="ml-1 w-16 rounded border px-2 py-1" /></label>
        <label>Tanggal <input v-model.number="dayForm.day" type="number" min="1" max="31" class="ml-1 w-16 rounded border px-2 py-1" /></label>
        <label>Kategori
          <select v-model="dayForm.category" class="ml-1 rounded border px-2 py-1">
            <option value="NASIONAL">Nasional</option>
            <option value="INTERNASIONAL">Internasional</option>
          </select>
        </label>
        <input v-model="dayForm.description" placeholder="Deskripsi (opsional)" class="rounded border px-2 py-1" />
        <button type="submit" class="rounded bg-gray-900 px-3 py-1 text-white">Tambah</button>
      </form>
    </section>
  </div>
</template>
