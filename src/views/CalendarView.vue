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
import { useRowReveal } from '@/lib/motion'
import AppDialog from '@/components/AppDialog.vue'
import type { DayCategory, ImportantDay } from '@/lib/types'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']

const auth = useAuthStore()
const loading = ref(true)
const loadError = ref('')
const days = ref<ImportantDay[]>([])
const listRef = ref<HTMLElement | null>(null)

const dialogOpen = ref(false)
const saving = ref(false)

function emptyForm() {
  return {
    name: '',
    month: 1,
    day: 1,
    category: 'NASIONAL' as DayCategory,
    description: '',
  }
}

const dayForm = ref(emptyForm())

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

function openCreate() {
  dayForm.value = emptyForm()
  dialogOpen.value = true
}

async function addDay() {
  if (saving.value) return
  saving.value = true
  try {
    await createImportantDay({
      name: dayForm.value.name,
      month: Number(dayForm.value.month),
      day: Number(dayForm.value.day),
      category: dayForm.value.category,
      description: dayForm.value.description || null,
    })
    toastSuccess('Hari besar sudah ditambahkan.')
    dialogOpen.value = false
    dayForm.value = emptyForm()
    days.value = await listImportantDays()
  } catch (e) {
    toastError(errorMessage(e))
  } finally {
    saving.value = false
  }
}

function removeDay(day: ImportantDay) {
  toastConfirm({
    title: 'Hapus hari besar ini?',
    message: `Hari besar "${day.name}" akan dihapus ya.`,
    onConfirm: async () => {
      await deleteImportantDay(day.id)
      days.value = await listImportantDays()
      toastSuccess('Hari besar sudah dihapus.')
    },
  })
}

useRowReveal(listRef, () => sortedDays.value.map((d) => d.id).join('|'))

onMounted(load)
</script>

<template>
  <div class="space-y-8">
    <div data-reveal class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p class="eyebrow">Kalender</p>
        <h1 class="page-title mt-2">Hari Besar</h1>
        <p class="lede mt-2">Hari besar nasional dan internasional. Dicatat di sini supaya bisa disiapkan dari jauh hari, tidak mepet.</p>
      </div>
      <button v-if="auth.admin" type="button" class="btn btn-primary" @click="openCreate">
        + Hari besar
      </button>
    </div>

    <p v-if="loadError" class="notice-error">{{ loadError }}</p>

    <section data-reveal class="ledger pt-4">
      <div class="flex flex-wrap items-baseline justify-between gap-2">
        <h2 class="section-title">Daftar hari besar</h2>
        <span class="num text-[11px] text-muted">{{ sortedDays.length }} hari</span>
      </div>

      <p v-if="loading" class="eyebrow mt-4">Sebentar, lagi dimuat...</p>
      <p v-else-if="sortedDays.length === 0" class="mt-4 text-sm text-muted">Belum ada hari besar yang tercatat.</p>
      <ul v-else ref="listRef" class="mt-2">
        <li
          v-for="d in sortedDays"
          :key="d.id"
          data-row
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

    <AppDialog
      v-model:open="dialogOpen"
      eyebrow="Kalender"
      title="Tambah hari besar"
      description="Akan masuk daftar. Kalau tanggalnya sudah dekat, otomatis muncul di dashboard."
    >
      <form class="space-y-5" @submit.prevent="addDay">
        <div class="grid grid-cols-2 gap-x-5 gap-y-4 sm:grid-cols-4">
          <label class="col-span-2 sm:col-span-4">
            <span class="field-label">Nama hari besar</span>
            <input v-model="dayForm.name" required placeholder="mis. Hari Pers Nasional" class="input" />
          </label>
          <label>
            <span class="field-label">Tanggal</span>
            <input v-model.number="dayForm.day" type="number" min="1" max="31" required class="input" />
          </label>
          <label>
            <span class="field-label">Bulan</span>
            <select v-model.number="dayForm.month" class="input">
              <option v-for="(label, idx) in MONTHS" :key="label" :value="idx + 1">{{ label }}</option>
            </select>
          </label>
          <label class="col-span-2">
            <span class="field-label">Kategori</span>
            <select v-model="dayForm.category" class="input">
              <option value="NASIONAL">Nasional</option>
              <option value="INTERNASIONAL">Internasional</option>
            </select>
          </label>
          <label class="col-span-2 sm:col-span-4">
            <span class="field-label">Deskripsi (opsional)</span>
            <input v-model="dayForm.description" placeholder="Catatan singkat (opsional)" class="input" />
          </label>
        </div>
        <div class="flex gap-2 pt-1">
          <button type="button" class="btn btn-quiet flex-1" @click="dialogOpen = false">Batal</button>
          <button type="submit" class="btn btn-primary flex-1" :disabled="saving">
            {{ saving ? 'Menyimpan...' : 'Tambah' }}
          </button>
        </div>
      </form>
    </AppDialog>
  </div>
</template>
