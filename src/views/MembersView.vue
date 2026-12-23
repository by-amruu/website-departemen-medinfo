<script setup lang="ts">
import { onMounted, ref, reactive } from 'vue'
import {
  listProfiles,
  adminUpdateMember,
  importMembersCsv,
  type ImportApiResult,
} from '@/lib/services/profiles'
import { ROLE_LABEL } from '@/lib/labels'
import { formatDateId } from '@/lib/domain/dates'
import { errorMessage } from '@/lib/ui'
import type { Profile, Role } from '@/lib/types'

const loading = ref(true)
const error = ref('')
const message = ref('')

const members = ref<Profile[]>([])
const edits = reactive<Record<string, { name: string; phone_wa: string; birth_date: string; role: Role; is_active: boolean }>>({})

const csvText = ref('')
const csvFileName = ref('')
const defaultPassword = ref('')
const importBusy = ref(false)
const importResult = ref<ImportApiResult | null>(null)

function editOf(id: string) {
  return edits[id] as { name: string; phone_wa: string; birth_date: string; role: Role; is_active: boolean }
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    members.value = await listProfiles(true)
    for (const id of Object.keys(edits)) delete edits[id]
    for (const m of members.value) {
      edits[m.id] = {
        name: m.name,
        phone_wa: m.phone_wa ?? '',
        birth_date: m.birth_date ?? '',
        role: m.role,
        is_active: m.is_active,
      }
    }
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

function saveMember(id: string) {
  const e = editOf(id)
  return run(async () => {
    await adminUpdateMember(id, {
      name: e.name,
      phone_wa: e.phone_wa || null,
      birth_date: e.birth_date || null,
      role: e.role,
      is_active: e.is_active,
    })
    await load()
  }, 'Data anggota diperbarui.')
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
    <h1 class="text-xl font-semibold">Anggota & Role</h1>

    <p v-if="error" class="rounded border border-red-300 bg-red-50 p-2 text-sm text-red-700">{{ error }}</p>
    <p v-if="message" class="rounded border border-green-300 bg-green-50 p-2 text-sm text-green-700">{{ message }}</p>

    <section class="space-y-3 rounded border bg-white p-4">
      <h2 class="font-semibold">Daftar anggota</h2>
      <p v-if="loading" class="text-sm text-gray-500">Memuat...</p>
      <div v-else class="space-y-2">
        <div v-for="m in members" :key="m.id" class="grid gap-2 rounded border p-3 text-sm md:grid-cols-12 md:items-end">
          <label class="md:col-span-3">Nama
            <input v-model="editOf(m.id).name" class="mt-1 w-full rounded border px-2 py-1" />
          </label>
          <div class="md:col-span-3">
            <div class="text-xs text-gray-500">Email</div>
            <div class="break-all">{{ m.email }}</div>
          </div>
          <label class="md:col-span-2">No. WhatsApp
            <input v-model="editOf(m.id).phone_wa" placeholder="08..." class="mt-1 w-full rounded border px-2 py-1" />
          </label>
          <label class="md:col-span-2">Tanggal lahir
            <input v-model="editOf(m.id).birth_date" type="date" class="mt-1 w-full rounded border px-2 py-1" />
            <span v-if="m.birth_date" class="text-xs text-gray-500">{{ formatDateId(m.birth_date) }}</span>
          </label>
          <label class="md:col-span-1">Role
            <select v-model="editOf(m.id).role" class="mt-1 w-full rounded border px-1 py-1">
              <option v-for="(label, key) in ROLE_LABEL" :key="key" :value="key">{{ label }}</option>
            </select>
          </label>
          <div class="flex items-center gap-2 md:col-span-1">
            <label class="flex items-center gap-1 text-xs">
              <input v-model="editOf(m.id).is_active" type="checkbox" /> Aktif
            </label>
            <button type="button" class="rounded bg-gray-900 px-2 py-1 text-xs text-white" @click="saveMember(m.id)">Simpan</button>
          </div>
        </div>
      </div>
    </section>

    <section class="space-y-3 rounded border bg-white p-4 text-sm">
      <h2 class="font-semibold">Impor anggota dari CSV/Excel</h2>
      <p class="text-xs text-gray-600">
        Header yang dikenali: <code>nama</code>, <code>email</code> (wajib), <code>no_wa</code>, <code>tanggal_lahir</code>, <code>role</code>.
        Role: Presma / Kadep / Anggota. Tanggal lahir: YYYY-MM-DD atau DD/MM/YYYY. Pemisah koma atau titik koma.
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
        placeholder="nama,email,no_wa,tanggal_lahir,role&#10;Budi Santoso,budi@example.com,081234567890,2001-08-17,Anggota"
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
