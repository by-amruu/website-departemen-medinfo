<script setup lang="ts">
import { onMounted, ref, computed } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { listProjects, createProject } from '@/lib/services/projects'
import { formatDateId } from '@/lib/domain/dates'
import {
  PROJECT_STATUS_LABEL,
  PROJECT_TYPE_LABEL,
  PRIORITY_LABEL,
} from '@/lib/labels'
import { errorMessage } from '@/lib/ui'
import { toastError, toastSuccess } from '@/lib/toast'
import type { Priority, Project, ProjectStatus, ProjectType } from '@/lib/types'

const auth = useAuthStore()
const projects = ref<Project[]>([])
const loading = ref(true)
const error = ref('')

const filterType = ref<'' | ProjectType>('')
const filterStatus = ref<'' | ProjectStatus>('')

const showForm = ref(false)
const form = ref({
  title: '',
  description: '',
  type: 'MEDINFO' as ProjectType,
  priority: 'SEDANG' as Priority,
  owner_name: '',
  start_date: '',
  end_date: '',
})

const filtered = computed(() =>
  projects.value.filter(
    (p) => (!filterType.value || p.type === filterType.value) && (!filterStatus.value || p.status === filterStatus.value),
  ),
)

function statusTone(status: ProjectStatus): string {
  if (status === 'BERJALAN' || status === 'REVIEW') return 'text-navy'
  if (status === 'SELESAI' || status === 'DIBATALKAN') return 'text-muted'
  if (status === 'DITUNDA') return 'text-alert'
  return 'text-ink-soft'
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    projects.value = await listProjects()
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}

async function submit() {
  try {
    const created = await createProject({
      title: form.value.title,
      description: form.value.description || null,
      type: form.value.type,
      priority: form.value.priority,
      owner_name: form.value.owner_name || null,
      start_date: form.value.start_date || null,
      end_date: form.value.end_date || null,
    })
    toastSuccess(`Proker "${created.title}" dibuat.`)
    form.value = { title: '', description: '', type: 'MEDINFO', priority: 'SEDANG', owner_name: '', start_date: '', end_date: '' }
    showForm.value = false
    await load()
  } catch (e) {
    toastError(errorMessage(e))
  }
}

onMounted(load)
</script>

<template>
  <div class="space-y-8">
    <div class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p class="eyebrow">Program kerja</p>
        <h1 class="page-title mt-2">Program Kerja</h1>
        <p class="lede mt-2">{{ projects.length }} proker tercatat, dari perencanaan sampai selesai.</p>
      </div>
      <button
        v-if="auth.admin"
        type="button"
        class="btn"
        :class="showForm ? 'btn-quiet' : 'btn-primary'"
        @click="showForm = !showForm"
      >
        {{ showForm ? 'Tutup form' : '+ Proker baru' }}
      </button>
    </div>

    <p v-if="error" class="notice-error">{{ error }}</p>

    <form v-if="showForm" class="ledger space-y-5 pt-4" @submit.prevent="submit">
      <h2 class="section-title">Buat proker</h2>
      <div class="grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-12">
        <label class="lg:col-span-6">
          <span class="field-label">Judul proker</span>
          <input v-model="form.title" required placeholder="mis. Publikasi Musyawarah Besar" class="input" />
        </label>
        <label class="lg:col-span-3">
          <span class="field-label">Tipe</span>
          <select v-model="form.type" class="input">
            <option value="MEDINFO">Medinfo</option>
            <option value="BEM">BEM</option>
          </select>
        </label>
        <label class="lg:col-span-3">
          <span class="field-label">Prioritas</span>
          <select v-model="form.priority" class="input">
            <option v-for="(label, key) in PRIORITY_LABEL" :key="key" :value="key">{{ label }}</option>
          </select>
        </label>
        <label class="sm:col-span-2 lg:col-span-4">
          <span class="field-label">Penanggung jawab</span>
          <input v-model="form.owner_name" placeholder="Ketik nama orang" class="input" />
        </label>
        <label class="lg:col-span-4">
          <span class="field-label">Mulai</span>
          <input v-model="form.start_date" type="date" class="input" />
        </label>
        <label class="lg:col-span-4">
          <span class="field-label">Selesai</span>
          <input v-model="form.end_date" type="date" class="input" />
        </label>
        <label class="sm:col-span-2 lg:col-span-12">
          <span class="field-label">Deskripsi (opsional)</span>
          <textarea v-model="form.description" rows="2" placeholder="Tujuan dan catatan singkat proker" class="input"></textarea>
        </label>
      </div>
      <div class="flex flex-wrap gap-2">
        <button type="submit" class="btn btn-primary">Simpan proker</button>
        <button type="button" class="btn btn-quiet" @click="showForm = false">Batal</button>
      </div>
    </form>

    <div class="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 border-b border-rule pb-4">
      <div class="flex flex-wrap items-end gap-x-6 gap-y-3">
        <label class="w-40">
          <span class="field-label">Filter tipe</span>
          <select v-model="filterType" class="input">
            <option value="">Semua</option>
            <option value="MEDINFO">Medinfo</option>
            <option value="BEM">BEM</option>
          </select>
        </label>
        <label class="w-44">
          <span class="field-label">Filter status</span>
          <select v-model="filterStatus" class="input">
            <option value="">Semua</option>
            <option v-for="(label, key) in PROJECT_STATUS_LABEL" :key="key" :value="key">{{ label }}</option>
          </select>
        </label>
      </div>
      <span class="num text-[11px] text-muted">{{ filtered.length }} dari {{ projects.length }} proker</span>
    </div>

    <p v-if="loading" class="eyebrow">Memuat...</p>
    <p v-else-if="filtered.length === 0" class="text-sm text-muted">Belum ada proker.</p>
    <div v-else class="overflow-x-auto">
      <table class="data-table">
        <thead>
          <tr>
            <th>Judul</th>
            <th>Tipe</th>
            <th>Status</th>
            <th>Prioritas</th>
            <th>PIC</th>
            <th>Tenggat</th>
            <th>Progres</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="p in filtered" :key="p.id">
            <td>
              <RouterLink :to="`/proker/${p.id}`" class="link link-strong">{{ p.title }}</RouterLink>
            </td>
            <td class="whitespace-nowrap">{{ PROJECT_TYPE_LABEL[p.type] }}</td>
            <td class="whitespace-nowrap">
              <span class="inline-flex items-center gap-2">
                <span class="mark" :class="statusTone(p.status)" aria-hidden="true"></span>
                {{ PROJECT_STATUS_LABEL[p.status] }}
              </span>
            </td>
            <td class="whitespace-nowrap text-ink-soft">{{ PRIORITY_LABEL[p.priority] }}</td>
            <td>{{ p.owner_name || '—' }}</td>
            <td class="num whitespace-nowrap text-xs">{{ p.end_date ? formatDateId(p.end_date) : '—' }}</td>
            <td class="num whitespace-nowrap text-xs">{{ p.progress }}%</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
