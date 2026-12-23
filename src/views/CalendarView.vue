<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import {
  listImportantDays,
  createImportantDay,
  deleteImportantDay,
} from '@/lib/services/importantDays'
import { DAY_CATEGORY_LABEL } from '@/lib/labels'
import { errorMessage } from '@/lib/ui'
import type { DayCategory, ImportantDay } from '@/lib/types'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']

const auth = useAuthStore()
const loading = ref(true)
const error = ref('')
const message = ref('')
const days = ref<ImportantDay[]>([])

const dayForm = ref({
  name: '',
  month: 1,
  day: 1,
  category: 'NASIONAL' as DayCategory,
  description: '',
})

const sortedDays = computed(() =>
  [...days.value].sort((a, b) => a.month - b.month || a.day - b.day || a.name.localeCompare(b.name)),
)

function formatDayMonth(month: number, day: number): string {
  const label = MONTHS[month - 1] ?? String(month)
  return `${day} ${label}`
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    days.value = await listImportantDays()
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}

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

function removeDay(day: ImportantDay) {
  if (!confirm(`Hapus hari besar "${day.name}"?`)) return
  return run(async () => {
    await deleteImportantDay(day.id)
    days.value = await listImportantDays()
  }, 'Hari besar dihapus.')
}

onMounted(load)
</script>

<template>
  <div class="space-y-6">
    <h1 class="text-xl font-semibold">Hari Besar</h1>

    <p v-if="error" class="rounded border border-red-300 bg-red-50 p-2 text-sm text-red-700">{{ error }}</p>
    <p v-if="message" class="rounded border border-green-300 bg-green-50 p-2 text-sm text-green-700">{{ message }}</p>

    <section class="space-y-3 rounded border bg-white p-4">
      <h2 class="font-semibold">Daftar hari besar</h2>
      <p v-if="loading" class="text-sm text-gray-500">Memuat...</p>
      <p v-else-if="sortedDays.length === 0" class="text-sm text-gray-500">Belum ada hari besar.</p>
      <ul v-else class="divide-y text-sm">
        <li v-for="d in sortedDays" :key="d.id" class="flex flex-wrap items-center justify-between gap-2 py-2">
          <span>
            <span class="font-medium">{{ formatDayMonth(d.month, d.day) }}</span> — {{ d.name }}
            <span class="ml-1 rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-600">{{ DAY_CATEGORY_LABEL[d.category] }}</span>
            <span v-if="d.description" class="block text-xs text-gray-500">{{ d.description }}</span>
          </span>
          <button
            v-if="auth.admin"
            type="button"
            class="rounded border border-red-300 px-2 py-1 text-xs text-red-700"
            @click="removeDay(d)"
          >
            Hapus
          </button>
        </li>
      </ul>
    </section>

    <section v-if="auth.admin" class="space-y-3 rounded border bg-white p-4">
      <h2 class="font-semibold">Tambah hari besar</h2>
      <form class="flex flex-wrap items-end gap-3 text-sm" @submit.prevent="addDay">
        <input v-model="dayForm.name" required placeholder="Nama hari besar" class="flex-1 rounded border px-2 py-1" />
        <label>Tanggal
          <input v-model.number="dayForm.day" type="number" min="1" max="31" class="ml-1 w-16 rounded border px-2 py-1" />
        </label>
        <label>Bulan
          <select v-model.number="dayForm.month" class="ml-1 rounded border px-2 py-1">
            <option v-for="(label, idx) in MONTHS" :key="label" :value="idx + 1">{{ label }}</option>
          </select>
        </label>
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
