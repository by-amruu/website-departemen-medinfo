<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import {
  listDriveLinks,
  createDriveLink,
  updateDriveLink,
  deleteDriveLink,
} from '@/lib/services/driveLinks'
import { listProjects } from '@/lib/services/projects'
import { canEditDriveLink } from '@/lib/domain/permissions'
import { errorMessage } from '@/lib/ui'
import type { DriveLink, Project } from '@/lib/types'

const auth = useAuthStore()
const loading = ref(true)
const error = ref('')
const message = ref('')

const links = ref<DriveLink[]>([])
const projects = ref<Project[]>([])
const filterCategory = ref('')
const filterSearch = ref('')

const form = ref({ title: '', url: '', category: 'UMUM', project_id: '', description: '' })
const editId = ref<string | null>(null)
const editForm = ref({ title: '', url: '', category: '', project_id: '', description: '' })

async function load() {
  loading.value = true
  error.value = ''
  try {
    const [l, p] = await Promise.all([
      listDriveLinks({ category: filterCategory.value, search: filterSearch.value }),
      listProjects(),
    ])
    links.value = l
    projects.value = p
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

function submit() {
  return run(async () => {
    await createDriveLink({
      title: form.value.title,
      url: form.value.url,
      category: form.value.category,
      project_id: form.value.project_id || null,
      description: form.value.description || null,
    })
    form.value = { title: '', url: '', category: 'UMUM', project_id: '', description: '' }
    await load()
  }, 'Tautan dokumentasi disimpan.')
}

function canEdit(link: DriveLink): boolean {
  return canEditDriveLink(auth.profile, link)
}

function startEdit(link: DriveLink) {
  editId.value = link.id
  editForm.value = {
    title: link.title,
    url: link.url,
    category: link.category,
    project_id: link.project_id ?? '',
    description: link.description ?? '',
  }
}

function saveEdit(id: string) {
  return run(async () => {
    await updateDriveLink(id, {
      title: editForm.value.title,
      url: editForm.value.url,
      category: editForm.value.category,
      project_id: editForm.value.project_id || null,
      description: editForm.value.description || null,
    })
    editId.value = null
    await load()
  }, 'Tautan dokumentasi diperbarui.')
}

function remove(link: DriveLink) {
  if (!confirm(`Hapus tautan "${link.title}"?`)) return
  return run(async () => {
    await deleteDriveLink(link.id)
    await load()
  }, 'Tautan dokumentasi dihapus.')
}

function projectTitle(id: string | null): string {
  return projects.value.find((p) => p.id === id)?.title ?? ''
}

onMounted(load)
</script>

<template>
  <div class="space-y-4">
    <h1 class="text-xl font-semibold">Dokumentasi Google Drive</h1>

    <p v-if="error" class="rounded border border-red-300 bg-red-50 p-2 text-sm text-red-700">{{ error }}</p>
    <p v-if="message" class="rounded border border-green-300 bg-green-50 p-2 text-sm text-green-700">{{ message }}</p>

    <form class="flex flex-wrap items-end gap-2 rounded border bg-white p-3 text-sm" @submit.prevent="load">
      <label>Kategori <input v-model="filterCategory" placeholder="mis. RAPAT" class="ml-1 rounded border px-2 py-1" /></label>
      <label>Cari <input v-model="filterSearch" placeholder="judul / deskripsi" class="ml-1 rounded border px-2 py-1" /></label>
      <button type="submit" class="rounded border px-3 py-1">Terapkan filter</button>
    </form>

    <form class="space-y-2 rounded border bg-white p-4 text-sm" @submit.prevent="submit">
      <h2 class="font-semibold">Tambah tautan dokumentasi</h2>
      <div class="flex flex-wrap gap-2">
        <input v-model="form.title" required placeholder="Judul dokumentasi" class="flex-1 rounded border px-2 py-1" />
        <input v-model="form.url" required type="url" placeholder="https://drive.google.com/..." class="flex-[2] rounded border px-2 py-1" />
      </div>
      <div class="flex flex-wrap items-end gap-2">
        <input v-model="form.category" placeholder="Kategori (default UMUM)" class="w-40 rounded border px-2 py-1" />
        <select v-model="form.project_id" class="rounded border px-2 py-1">
          <option value="">Terkait proker (opsional)</option>
          <option v-for="p in projects" :key="p.id" :value="p.id">{{ p.title }}</option>
        </select>
        <input v-model="form.description" placeholder="Deskripsi (opsional)" class="flex-1 rounded border px-2 py-1" />
        <button type="submit" class="rounded bg-gray-900 px-3 py-1 text-white">Simpan</button>
      </div>
    </form>

    <p v-if="loading" class="text-sm text-gray-500">Memuat...</p>
    <p v-else-if="links.length === 0" class="text-sm text-gray-500">Belum ada tautan dokumentasi.</p>
    <div v-else class="space-y-2">
      <div v-for="link in links" :key="link.id" class="space-y-2 rounded border bg-white p-3 text-sm">
        <template v-if="editId === link.id">
          <div class="flex flex-wrap gap-2">
            <input v-model="editForm.title" class="flex-1 rounded border px-2 py-1" />
            <input v-model="editForm.url" class="flex-[2] rounded border px-2 py-1" />
          </div>
          <div class="flex flex-wrap items-end gap-2">
            <input v-model="editForm.category" class="w-40 rounded border px-2 py-1" />
            <select v-model="editForm.project_id" class="rounded border px-2 py-1">
              <option value="">Tanpa proker</option>
              <option v-for="p in projects" :key="p.id" :value="p.id">{{ p.title }}</option>
            </select>
            <input v-model="editForm.description" placeholder="Deskripsi" class="flex-1 rounded border px-2 py-1" />
            <button type="button" class="rounded bg-gray-900 px-3 py-1 text-white" @click="saveEdit(link.id)">Simpan</button>
            <button type="button" class="rounded border px-3 py-1" @click="editId = null">Batal</button>
          </div>
        </template>
        <template v-else>
          <div class="flex flex-wrap items-start justify-between gap-2">
            <div>
              <a :href="link.url" target="_blank" rel="noopener" class="font-medium underline">{{ link.title }}</a>
              <span class="ml-2 rounded bg-gray-100 px-2 py-0.5 text-xs">{{ link.category }}</span>
              <span v-if="link.project_id" class="ml-2 text-xs text-gray-500">Proker: {{ projectTitle(link.project_id) }}</span>
            </div>
            <div v-if="canEdit(link)" class="flex gap-2 text-xs">
              <button type="button" class="rounded border px-2 py-1" @click="startEdit(link)">Edit</button>
              <button type="button" class="rounded border border-red-300 px-2 py-1 text-red-700" @click="remove(link)">Hapus</button>
            </div>
          </div>
          <p v-if="link.description" class="text-xs text-gray-600">{{ link.description }}</p>
        </template>
      </div>
    </div>
  </div>
</template>
