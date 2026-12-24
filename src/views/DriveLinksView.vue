<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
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
import { useRowReveal } from '@/lib/motion'
import AppDialog from '@/components/AppDialog.vue'
import type { DriveLink, Project } from '@/lib/types'

const auth = useAuthStore()
const loading = ref(true)
const error = ref('')

const links = ref<DriveLink[]>([])
const projects = ref<Project[]>([])
const filterCategory = ref('')
const filterSearch = ref('')
const listRef = ref<HTMLElement | null>(null)

const dialogOpen = ref(false)
const saving = ref(false)
const editingId = ref<string | null>(null)

function emptyForm() {
  return { title: '', url: '', category: 'UMUM', project_id: '', description: '' }
}

const form = ref(emptyForm())

watch(dialogOpen, (open) => {
  if (!open) {
    editingId.value = null
    form.value = emptyForm()
  }
})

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

function openCreate() {
  editingId.value = null
  form.value = emptyForm()
  dialogOpen.value = true
}

function startEdit(link: DriveLink) {
  editingId.value = link.id
  form.value = {
    title: link.title,
    url: link.url,
    category: link.category,
    project_id: link.project_id ?? '',
    description: link.description ?? '',
  }
  dialogOpen.value = true
}

async function submit() {
  if (saving.value) return
  saving.value = true
  const id = editingId.value
  try {
    const payload = {
      title: form.value.title,
      url: form.value.url,
      category: form.value.category,
      project_id: form.value.project_id || null,
      description: form.value.description || null,
    }
    if (id) {
      await updateDriveLink(id, payload)
      toastSuccess('Tautane wis diowahi.')
    } else {
      await createDriveLink(payload)
      toastSuccess('Tautane wis disimpen.')
    }
    dialogOpen.value = false
    await load()
  } catch (e) {
    toastError(errorMessage(e))
  } finally {
    saving.value = false
  }
}

function canEdit(link: DriveLink): boolean {
  return canEditDriveLink(auth.profile, link)
}

function remove(link: DriveLink) {
  toastConfirm({
    title: 'Hapus tautan kiye?',
    message: `Tautan "${link.title}" arep dihapus ya.`,
    onConfirm: async () => {
      await deleteDriveLink(link.id)
      await load()
      toastSuccess('Tautane wis dihapus.')
    },
  })
}

function projectTitle(id: string | null): string {
  return projects.value.find((p) => p.id === id)?.title ?? ''
}

useRowReveal(listRef, () => links.value.map((l) => l.id).join('|'))

onMounted(load)
</script>

<template>
  <div class="space-y-8">
    <div data-reveal class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p class="eyebrow">Dokumentasi</p>
        <h1 class="page-title mt-2">Dokumentasi Google Drive</h1>
        <p class="lede mt-2">Tautan folder karo berkas dokumentasi kegiatan — disimpen nang kene ben gampang digoleti maning.</p>
      </div>
      <button v-if="auth.profile" type="button" class="btn btn-primary" @click="openCreate">
        + Tautan
      </button>
    </div>

    <p v-if="error" class="notice-error">{{ error }}</p>

    <form
      data-reveal
      class="flex flex-wrap items-end gap-x-5 gap-y-3 border-b border-rule pb-4"
      @submit.prevent="load"
    >
      <label class="w-44">
        <span class="field-label">Kategori</span>
        <input v-model="filterCategory" placeholder="mis. RAPAT" class="input" />
      </label>
      <label class="w-60">
        <span class="field-label">Goleti</span>
        <input v-model="filterSearch" placeholder="judul / deskripsi" class="input" />
      </label>
      <button type="submit" class="btn btn-quiet">Tampilna</button>
    </form>

    <section data-reveal class="ledger pt-4">
      <div class="flex flex-wrap items-baseline justify-between gap-2">
        <h2 class="section-title">Tautan sing wis disimpen</h2>
        <span class="num text-[11px] text-muted">{{ links.length }} tautan</span>
      </div>

      <p v-if="loading" class="eyebrow mt-4">Sabar, lagi dimuat...</p>
      <p v-else-if="links.length === 0" class="mt-4 text-sm text-muted">Urung ana tautan dokumentasi.</p>
      <ul v-else ref="listRef" class="mt-2">
        <li v-for="link in links" :key="link.id" data-row class="border-b border-rule py-4 last:border-b-0">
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
        </li>
      </ul>
    </section>

    <AppDialog
      v-model:open="dialogOpen"
      eyebrow="Dokumentasi"
      :title="editingId ? 'Edit tautan dokumentasi' : 'Tambah tautan dokumentasi'"
      :icon="editingId ? '✎' : '+'"
      wide
      :description="
        editingId
          ? 'Owahi judul, URL, utawa ganti proker sing dikaitna.'
          : 'Tempel tautan Google Drive-e ning kene, karo crita singkat bae nek perlu.'
      "
    >
      <form class="space-y-5" @submit.prevent="submit">
        <div class="grid gap-x-5 gap-y-4 sm:grid-cols-2">
          <label>
            <span class="field-label">Judul dokumentasi</span>
            <input v-model="form.title" required placeholder="mis. Dokumentasi Rapat Kerja" class="input" />
          </label>
          <label>
            <span class="field-label">Kategori</span>
            <input v-model="form.category" placeholder="UMUM" class="input" />
          </label>
          <label class="sm:col-span-2">
            <span class="field-label">URL Google Drive</span>
            <input v-model="form.url" required type="url" placeholder="https://drive.google.com/..." class="input" />
          </label>
          <label>
            <span class="field-label">Kaitna karo proker (nek ana)</span>
            <select v-model="form.project_id" class="input">
              <option value="">Ora ana prokere</option>
              <option v-for="p in projects" :key="p.id" :value="p.id">{{ p.title }}</option>
            </select>
          </label>
          <label>
            <span class="field-label">Deskripsi (opsional)</span>
            <input v-model="form.description" placeholder="Catetan singkat bae" class="input" />
          </label>
        </div>
        <div class="flex gap-2 pt-1">
          <button type="button" class="btn btn-quiet flex-1" @click="dialogOpen = false">Batal</button>
          <button type="submit" class="btn btn-primary flex-1" :disabled="saving">
            {{ saving ? 'Lagi disimpen...' : editingId ? 'Simpen owahan-e' : 'Simpen bae' }}
          </button>
        </div>
      </form>
    </AppDialog>
  </div>
</template>
