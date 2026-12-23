<script setup lang="ts">
import { onMounted, ref, computed } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { listProjects, createProject } from '@/lib/services/projects'
import { listProfiles } from '@/lib/services/profiles'
import { formatDateId } from '@/lib/domain/dates'
import {
  PROJECT_STATUS_LABEL,
  PROJECT_TYPE_LABEL,
  PRIORITY_LABEL,
} from '@/lib/labels'
import { errorMessage } from '@/lib/ui'
import type { Priority, Profile, Project, ProjectStatus, ProjectType } from '@/lib/types'

const auth = useAuthStore()
const projects = ref<Project[]>([])
const members = ref<Profile[]>([])
const loading = ref(true)
const error = ref('')
const message = ref('')

const filterType = ref<'' | ProjectType>('')
const filterStatus = ref<'' | ProjectStatus>('')

const showForm = ref(false)
const form = ref({
  title: '',
  description: '',
  type: 'MEDINFO' as ProjectType,
  priority: 'SEDANG' as Priority,
  owner_id: '',
  start_date: '',
  end_date: '',
})

const filtered = computed(() =>
  projects.value.filter(
    (p) => (!filterType.value || p.type === filterType.value) && (!filterStatus.value || p.status === filterStatus.value),
  ),
)

function memberName(id: string | null | undefined): string {
  if (!id) return '-'
  return members.value.find((m) => m.id === id)?.name ?? '-'
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    const [p, m] = await Promise.all([listProjects(), listProfiles(false)])
    projects.value = p
    members.value = m
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}

async function submit() {
  error.value = ''
  message.value = ''
  try {
    const created = await createProject({
      title: form.value.title,
      description: form.value.description || null,
      type: form.value.type,
      priority: form.value.priority,
      owner_id: form.value.owner_id || null,
      start_date: form.value.start_date || null,
      end_date: form.value.end_date || null,
    })
    message.value = `Proker "${created.title}" dibuat.`
    form.value = { title: '', description: '', type: 'MEDINFO', priority: 'SEDANG', owner_id: '', start_date: '', end_date: '' }
    showForm.value = false
    await load()
  } catch (e) {
    error.value = errorMessage(e)
  }
}

onMounted(load)
</script>

<template>
  <div class="space-y-4">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h1 class="text-xl font-semibold">Program Kerja</h1>
      <button v-if="auth.admin" class="rounded bg-gray-900 px-3 py-1 text-sm text-white" @click="showForm = !showForm">
        {{ showForm ? 'Tutup' : '+ Proker baru' }}
      </button>
    </div>

    <p v-if="error" class="rounded border border-red-300 bg-red-50 p-2 text-sm text-red-700">{{ error }}</p>
    <p v-if="message" class="rounded border border-green-300 bg-green-50 p-2 text-sm text-green-700">{{ message }}</p>

    <form v-if="showForm" class="space-y-3 rounded border bg-white p-4" @submit.prevent="submit">
      <h2 class="font-semibold">Buat proker</h2>
      <input v-model="form.title" required placeholder="Judul proker" class="w-full rounded border px-2 py-1" />
      <textarea v-model="form.description" placeholder="Deskripsi (opsional)" class="w-full rounded border px-2 py-1" />
      <div class="flex flex-wrap gap-3 text-sm">
        <label>Tipe
          <select v-model="form.type" class="ml-1 rounded border px-2 py-1">
            <option value="MEDINFO">Medinfo</option>
            <option value="BEM">BEM</option>
          </select>
        </label>
        <label>Prioritas
          <select v-model="form.priority" class="ml-1 rounded border px-2 py-1">
            <option v-for="(label, key) in PRIORITY_LABEL" :key="key" :value="key">{{ label }}</option>
          </select>
        </label>
        <label>Penanggung jawab
          <select v-model="form.owner_id" class="ml-1 rounded border px-2 py-1">
            <option value="">-</option>
            <option v-for="m in members" :key="m.id" :value="m.id">{{ m.name }}</option>
          </select>
        </label>
      </div>
      <div class="flex flex-wrap gap-3 text-sm">
        <label>Mulai <input v-model="form.start_date" type="date" class="ml-1 rounded border px-2 py-1" /></label>
        <label>Selesai <input v-model="form.end_date" type="date" class="ml-1 rounded border px-2 py-1" /></label>
      </div>
      <button type="submit" class="rounded bg-gray-900 px-3 py-1 text-sm text-white">Simpan</button>
    </form>

    <div class="flex flex-wrap gap-3 text-sm">
      <label>Filter tipe
        <select v-model="filterType" class="ml-1 rounded border px-2 py-1">
          <option value="">Semua</option>
          <option value="MEDINFO">Medinfo</option>
          <option value="BEM">BEM</option>
        </select>
      </label>
      <label>Filter status
        <select v-model="filterStatus" class="ml-1 rounded border px-2 py-1">
          <option value="">Semua</option>
          <option v-for="(label, key) in PROJECT_STATUS_LABEL" :key="key" :value="key">{{ label }}</option>
        </select>
      </label>
    </div>

    <p v-if="loading" class="text-sm text-gray-500">Memuat...</p>
    <p v-else-if="filtered.length === 0" class="text-sm text-gray-500">Belum ada proker.</p>
    <div v-else class="overflow-x-auto rounded border bg-white">
      <table class="w-full text-left text-sm">
        <thead class="border-b bg-gray-50 text-xs uppercase text-gray-500">
          <tr>
            <th class="px-3 py-2">Judul</th>
            <th class="px-3 py-2">Tipe</th>
            <th class="px-3 py-2">Status</th>
            <th class="px-3 py-2">Prioritas</th>
            <th class="px-3 py-2">PIC</th>
            <th class="px-3 py-2">Tenggat</th>
            <th class="px-3 py-2">Progres</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="p in filtered" :key="p.id" class="border-b last:border-b-0">
            <td class="px-3 py-2">
              <RouterLink :to="`/proker/${p.id}`" class="font-medium underline">{{ p.title }}</RouterLink>
            </td>
            <td class="px-3 py-2">{{ PROJECT_TYPE_LABEL[p.type] }}</td>
            <td class="px-3 py-2">{{ PROJECT_STATUS_LABEL[p.status] }}</td>
            <td class="px-3 py-2">{{ PRIORITY_LABEL[p.priority] }}</td>
            <td class="px-3 py-2">{{ memberName(p.owner_id) }}</td>
            <td class="px-3 py-2">{{ p.end_date ? formatDateId(p.end_date) : '-' }}</td>
            <td class="px-3 py-2">{{ p.progress }}%</td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
