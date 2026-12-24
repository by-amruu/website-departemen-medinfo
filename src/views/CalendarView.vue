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
import { toastConfirm, toastError, toastSuccess } from '@/lib/toast'
import type { DayCategory, ImportantDay } from '@/lib/types'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']

const auth = useAuthStore()
const loading = ref(true)
const loadError = ref('')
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
  loadError.value = ''
  try {
    days.value = await listImportantDays()
  } catch (e) {
    loadError.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}

async function addDay() {
  try {
    await createImportantDay({
      name: dayForm.value.name,
      month: Number(dayForm.value.month),
      day: Number(dayForm.value.day),
      category: dayForm.value.category,
      description: dayForm.value.description || null,
    })
    dayForm.value = { name: '', month: 1, day: 1, category: 'NASIONAL', description: '' }
    toastSuccess('Hari besar ditambahkan.')
    days.value = await listImportantDays()
  } catch (e) {
    toastError(errorMessage(e))
  }
}

function removeDay(day: ImportantDay) {
  toastConfirm({
    title: 'Hapus hari besar?',
    message: `Hari besar "${day.name}" akan dihapus.`,
    onConfirm: async () => {
      await deleteImportantDay(day.id)
      days.value = await listImportantDays()
      toastSuccess('Hari besar dihapus.')
    },
  })
}

onMounted(load)
</script>

<template>
  <div class="space-y-8">
    <div>
      <p class="eyebrow">Kalender</p>
      <h1 class="page-title mt-2">Hari Besar</h1>
      <p class="lede mt-2">Peringatan hari besar nasional dan internasional untuk perencanaan konten.</p>
    </div>

    <p v-if="loadError" class="notice-error">{{ loadError }}</p>

    <section class="ledger pt-4">
      <div class="flex flex-wrap items-baseline justify-between gap-2">
        <h2 class="section-title">Daftar hari besar</h2>
        <span class="num text-[11px] text-muted">{{ sortedDays.length }} hari</span>
      </div>

      <p v-if="loading" class="eyebrow mt-4">Memuat...</p>
      <p v-else-if="sortedDays.length === 0" class="mt-4 text-sm text-muted">Belum ada hari besar.</p>
      <ul v-else class="mt-2">
        <li
          v-for="d in sortedDays"
          :key="d.id"
          class="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-rule py-3 last:border-b-0"
        >
          <div class="flex min-w-0 flex-1 items-baseline gap-4">
            <span class="num w-14 shrink-0 text-sm text-navy">{{ formatDayMonth(d.month, d.day) }}</span>
            <div class="min-w-0">
              <div class="font-medium">{{ d.name }}</div>
              <div class="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1">
                <span class="eyebrow">{{ DAY_CATEGORY_LABEL[d.category] }}</span>
                <span v-if="d.description" class="text-xs leading-relaxed text-muted">{{ d.description }}</span>
              </div>
            </div>
          </div>
          <button
            v-if="auth.admin"
            type="button"
            class="btn btn-danger btn-sm"
            @click="removeDay(d)"
          >
            Hapus
          </button>
        </li>
      </ul>
    </section>

    <section v-if="auth.admin" class="ledger pt-4">
      <h2 class="section-title">Tambah hari besar</h2>
      <form class="mt-4 grid gap-x-5 gap-y-4 sm:grid-cols-2 lg:grid-cols-12" @submit.prevent="addDay">
        <label class="sm:col-span-2 lg:col-span-4">
          <span class="field-label">Nama hari besar</span>
          <input v-model="dayForm.name" required placeholder="mis. Hari Pers Nasional" class="input" />
        </label>
        <label class="lg:col-span-1">
          <span class="field-label">Tanggal</span>
          <input v-model.number="dayForm.day" type="number" min="1" max="31" class="input" />
        </label>
        <label class="lg:col-span-2">
          <span class="field-label">Bulan</span>
          <select v-model.number="dayForm.month" class="input">
            <option v-for="(label, idx) in MONTHS" :key="label" :value="idx + 1">{{ label }}</option>
          </select>
        </label>
        <label class="lg:col-span-2">
          <span class="field-label">Kategori</span>
          <select v-model="dayForm.category" class="input">
            <option value="NASIONAL">Nasional</option>
            <option value="INTERNASIONAL">Internasional</option>
          </select>
        </label>
        <label class="sm:col-span-2 lg:col-span-3">
          <span class="field-label">Deskripsi (opsional)</span>
          <input v-model="dayForm.description" placeholder="Catatan singkat" class="input" />
        </label>
        <div class="sm:col-span-2 lg:col-span-12">
          <button type="submit" class="btn btn-primary">Tambah hari besar</button>
        </div>
      </form>
    </section>
  </div>
</template>
