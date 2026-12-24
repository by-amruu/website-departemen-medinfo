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
import { toastConfirm, toastError, toastSuccess } from '@/lib/toast'
import type { DriveLink, Project } from '@/lib/types'

const auth = useAuthStore()
const loading = ref(true)
const error = ref('')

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
  try {
    await action()
    if (successMessage) toastSuccess(successMessage)
  } catch (e) {
    toastError(errorMessage(e))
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
  toastConfirm({
    title: 'Hapus tautan dokumentasi?',
    message: `Tautan "${link.title}" akan dihapus.`,
    onConfirm: async () => {
      await deleteDriveLink(link.id)
      await load()
      toastSuccess('Tautan dokumentasi dihapus.')
    },
  })
}

function projectTitle(id: string | null): string {
  return projects.value.find((p) => p.id === id)?.title ?? ''
}

onMounted(load)
</script>

<template>
  <div class="space-y-8">
    <div>
      <p class="eyebrow">Dokumentasi</p>
      <h1 class="page-title mt-2">Dokumentasi Google Drive</h1>
      <p class="lede mt-2">Tautan folder dan berkas dokumentasi kegiatan.</p>
    </div>

    <p v-if="error" class="notice-error">{{ error }}</p>

    <form
      class="flex flex-wrap items-end gap-x-5 gap-y-3 border-b border-rule pb-4"
      @submit.prevent="load"
    >
      <label class="w-44">
        <span class="field-label">Kategori</span>
        <input v-model="filterCategory" placeholder="mis. RAPAT" class="input" />
      </label>
      <label class="w-60">
        <span class="field-label">Cari</span>
        <input v-model="filterSearch" placeholder="judul / deskripsi" class="input" />
      </label>
      <button type="submit" class="btn btn-quiet">Terapkan filter</button>
    </form>

    <form class="ledger space-y-4 pt-4" @submit.prevent="submit">
      <h2 class="section-title">Tambah tautan dokumentasi</h2>
      <div class="grid gap-x-5 gap-y-4 sm:grid-cols-2 lg:grid-cols-12">
        <label class="lg:col-span-4">
          <span class="field-label">Judul dokumentasi</span>
          <input v-model="form.title" required placeholder="mis. Dokumentasi Rapat Kerja" class="input" />
        </label>
        <label class="sm:col-span-2 lg:col-span-8">
          <span class="field-label">URL Google Drive</span>
          <input v-model="form.url" required type="url" placeholder="https://drive.google.com/..." class="input" />
        </label>
        <label class="lg:col-span-2">
          <span class="field-label">Kategori</span>
          <input v-model="form.category" placeholder="UMUM" class="input" />
        </label>
        <label class="lg:col-span-4">
          <span class="field-label">Terkait proker (opsional)</span>
          <select v-model="form.project_id" class="input">
            <option value="">Tanpa proker</option>
            <option v-for="p in projects" :key="p.id" :value="p.id">{{ p.title }}</option>
          </select>
        </label>
        <label class="sm:col-span-2 lg:col-span-4">
          <span class="field-label">Deskripsi (opsional)</span>
          <input v-model="form.description" placeholder="Catatan singkat" class="input" />
        </label>
        <div class="flex items-end lg:col-span-2">
          <button type="submit" class="btn btn-primary w-full">Simpan</button>
        </div>
      </div>
    </form>

    <section class="ledger pt-4">
      <div class="flex flex-wrap items-baseline justify-between gap-2">
        <h2 class="section-title">Tautan tersimpan</h2>
        <span class="num text-[11px] text-muted">{{ links.length }} tautan</span>
      </div>

      <p v-if="loading" class="eyebrow mt-4">Memuat...</p>
      <p v-else-if="links.length === 0" class="mt-4 text-sm text-muted">Belum ada tautan dokumentasi.</p>
      <ul v-else class="mt-2">
        <li v-for="link in links" :key="link.id" class="border-b border-rule py-4 last:border-b-0">
          <template v-if="editId === link.id">
            <div class="space-y-3">
              <div class="grid gap-x-5 gap-y-3 sm:grid-cols-2 lg:grid-cols-12">
                <input v-model="editForm.title" aria-label="Judul dokumentasi" class="input lg:col-span-4" />
                <input v-model="editForm.url" aria-label="URL Google Drive" class="input sm:col-span-2 lg:col-span-8" />
                <input v-model="editForm.category" aria-label="Kategori" placeholder="Kategori" class="input lg:col-span-2" />
                <select v-model="editForm.project_id" aria-label="Proker terkait" class="input lg:col-span-5">
                  <option value="">Tanpa proker</option>
                  <option v-for="p in projects" :key="p.id" :value="p.id">{{ p.title }}</option>
                </select>
                <input
                  v-model="editForm.description"
                  aria-label="Deskripsi"
                  placeholder="Deskripsi (opsional)"
                  class="input sm:col-span-2 lg:col-span-5"
                />
              </div>
              <div class="flex gap-2">
                <button type="button" class="btn btn-primary btn-sm" @click="saveEdit(link.id)">Simpan</button>
                <button type="button" class="btn btn-quiet btn-sm" @click="editId = null">Batal</button>
              </div>
            </div>
          </template>
          <template v-else>
            <div class="flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
              <div class="min-w-0 flex-1">
                <div class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <a :href="link.url" target="_blank" rel="noopener" class="link link-strong break-words">
                    {{ link.title }}
                  </a>
                  <span class="eyebrow">{{ link.category }}</span>
                </div>
                <p v-if="link.description" class="mt-1 max-w-2xl text-sm leading-relaxed text-ink-soft">
                  {{ link.description }}
                </p>
                <p v-if="link.project_id" class="eyebrow mt-1">Proker: {{ projectTitle(link.project_id) }}</p>
              </div>
              <div v-if="canEdit(link)" class="flex shrink-0 gap-2">
                <button type="button" class="btn btn-quiet btn-sm" @click="startEdit(link)">Edit</button>
                <button type="button" class="btn btn-danger btn-sm" @click="remove(link)">Hapus</button>
              </div>
            </div>
          </template>
        </li>
      </ul>
    </section>
  </div>
</template>
