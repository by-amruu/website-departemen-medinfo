<script setup lang="ts">
import { onMounted, ref, reactive } from 'vue'
import {
  listProfiles,
  adminUpdateMember,
  createMemberAccount,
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

const createForm = ref({
  name: '',
  email: '',
  phone_wa: '',
  birth_date: '',
  role: 'ANGGOTA' as Role,
  password: '',
})
const createBusy = ref(false)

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

function createMember() {
  error.value = ''
  message.value = ''
  const f = createForm.value
  if (!f.name.trim() || !f.email.trim() || !f.password) {
    error.value = 'Nama, email, dan kata sandi wajib diisi.'
    return
  }
  if (f.password.length < 8) {
    error.value = 'Kata sandi minimal 8 karakter.'
    return
  }
  createBusy.value = true
  createMemberAccount({
    name: f.name.trim(),
    email: f.email.trim(),
    password: f.password,
    role: f.role,
    phone_wa: f.phone_wa.trim() || null,
    birth_date: f.birth_date || null,
  })
    .then(async (member) => {
      message.value = `Akun ${member.name} (${member.email}) berhasil dibuat. Bagikan email dan kata sandi yang kamu isi.`
      createForm.value = {
        name: '',
        email: '',
        phone_wa: '',
        birth_date: '',
        role: 'ANGGOTA',
        password: '',
      }
      await load()
    })
    .catch((e) => {
      error.value = errorMessage(e)
    })
    .finally(() => {
      createBusy.value = false
    })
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

onMounted(load)
</script>

<template>
  <div class="space-y-6">
    <h1 class="text-xl font-semibold">Anggota Medinfo</h1>

    <p v-if="error" class="rounded border border-red-300 bg-red-50 p-2 text-sm text-red-700">{{ error }}</p>
    <p v-if="message" class="rounded border border-green-300 bg-green-50 p-2 text-sm text-green-700">{{ message }}</p>

    <section class="space-y-3 rounded border bg-white p-4 text-sm">
      <h2 class="font-semibold">Tambah akun Medinfo</h2>
      <p class="text-xs text-gray-600">
        Daftarkan semua orang yang masuk Medinfo: Presiden Mahasiswa, Wakil Presiden Mahasiswa, Kepala Departemen, dan Anggota Medinfo.
        Akun yang dibuat di sini hanya berlaku untuk Medinfo (tidak mengganggu akun portofolio).
      </p>
      <form class="grid gap-3 md:grid-cols-12 md:items-end" @submit.prevent="createMember">
        <label class="md:col-span-3">Nama
          <input v-model="createForm.name" required placeholder="Nama lengkap" class="mt-1 w-full rounded border px-2 py-1" />
        </label>
        <label class="md:col-span-3">Email
          <input v-model="createForm.email" required type="email" placeholder="nama@example.com" class="mt-1 w-full rounded border px-2 py-1" />
        </label>
        <label class="md:col-span-2">No. WhatsApp
          <input v-model="createForm.phone_wa" placeholder="08..." class="mt-1 w-full rounded border px-2 py-1" />
        </label>
        <label class="md:col-span-2">Tanggal lahir
          <input v-model="createForm.birth_date" type="date" class="mt-1 w-full rounded border px-2 py-1" />
        </label>
        <label class="md:col-span-2">Role
          <select v-model="createForm.role" class="mt-1 w-full rounded border px-1 py-1">
            <option v-for="(label, key) in ROLE_LABEL" :key="key" :value="key">{{ label }}</option>
          </select>
        </label>
        <label class="md:col-span-3">Kata sandi awal (min 8)
          <input v-model="createForm.password" required type="text" minlength="8" placeholder="min. 8 karakter" class="mt-1 w-full rounded border px-2 py-1" />
        </label>
        <div class="md:col-span-3">
          <button type="submit" :disabled="createBusy" class="rounded bg-gray-900 px-3 py-1 text-white disabled:opacity-50">
            {{ createBusy ? 'Membuat...' : 'Buat akun' }}
          </button>
        </div>
      </form>
    </section>

    <section class="space-y-3 rounded border bg-white p-4">
      <h2 class="font-semibold">Daftar akun Medinfo</h2>
      <p v-if="loading" class="text-sm text-gray-500">Memuat...</p>
      <p v-else-if="members.length === 0" class="text-sm text-gray-500">Belum ada akun Medinfo.</p>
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
  </div>
</template>
