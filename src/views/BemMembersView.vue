<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useAuthStore } from '@/stores/auth'
import {
  listBemMembers,
  createBemMember,
  updateBemMember,
  deleteBemMember,
} from '@/lib/services/bemMembers'
import { maxDayInMonth, wibToday } from '@/lib/domain/dates'
import { rankBemBirthdays } from '@/lib/domain/bemBirthdays'
import { BEM_POSITION_LABEL } from '@/lib/labels'
import { errorMessage } from '@/lib/ui'
import { toastConfirm, toastError, toastSuccess } from '@/lib/toast'
import type { BemMember, BemPosition } from '@/lib/types'

const MONTHS = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
]

const auth = useAuthStore()
const today = wibToday()

const loading = ref(true)
const loadError = ref('')
const creating = ref(false)
const members = ref<BemMember[]>([])

const form = reactive({
  full_name: '',
  position: 'ANGGOTA' as BemPosition,
  birth_day: 1,
  birth_month: 1,
})

const editingId = ref<string | null>(null)
const editForm = reactive({
  full_name: '',
  position: 'ANGGOTA' as BemPosition,
  birth_day: 1,
  birth_month: 1,
})

const ranked = computed(() => rankBemBirthdays(members.value, today))

function dayOptions(month: number): number[] {
  return Array.from({ length: maxDayInMonth(month) }, (_, i) => i + 1)
}

watch(
  () => form.birth_month,
  (month) => {
    if (form.birth_day > maxDayInMonth(month)) form.birth_day = maxDayInMonth(month)
  },
)
watch(
  () => editForm.birth_month,
  (month) => {
    if (editForm.birth_day > maxDayInMonth(month)) editForm.birth_day = maxDayInMonth(month)
  },
)

async function load() {
  loading.value = true
  loadError.value = ''
  try {
    members.value = await listBemMembers()
  } catch (e) {
    loadError.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}

async function submit() {
  if (creating.value) return
  if (!form.full_name.trim()) {
    toastError('Nama lengkap wajib diisi.')
    return
  }
  creating.value = true
  try {
    const created = await createBemMember({
      full_name: form.full_name,
      position: form.position,
      birth_day: form.birth_day,
      birth_month: form.birth_month,
    })
    form.full_name = ''
    form.position = 'ANGGOTA'
    form.birth_day = 1
    form.birth_month = 1
    toastSuccess(`Anggota ${created.full_name} ditambahkan.`)
    await load()
  } catch (e) {
    toastError(errorMessage(e))
  } finally {
    creating.value = false
  }
}

function startEdit(member: BemMember) {
  editingId.value = member.id
  editForm.full_name = member.full_name
  editForm.position = member.position
  editForm.birth_day = member.birth_day
  editForm.birth_month = member.birth_month
}

function cancelEdit() {
  editingId.value = null
}

async function saveEdit(id: string) {
  if (!editForm.full_name.trim()) {
    toastError('Nama lengkap wajib diisi.')
    return
  }
  try {
    await updateBemMember(id, {
      full_name: editForm.full_name,
      position: editForm.position,
      birth_day: editForm.birth_day,
      birth_month: editForm.birth_month,
    })
    editingId.value = null
    toastSuccess('Data anggota BEM diperbarui.')
    await load()
  } catch (e) {
    toastError(errorMessage(e))
  }
}

function removeMember(member: BemMember) {
  toastConfirm({
    title: 'Hapus anggota BEM?',
    message: `Data "${member.full_name}" akan dihapus dari katalog ulang tahun.`,
    onConfirm: async () => {
      await deleteBemMember(member.id)
      await load()
      toastSuccess(`Anggota ${member.full_name} dihapus.`)
    },
  })
}

onMounted(load)
</script>

<template>
  <div class="space-y-6">
    <div>
      <h1 class="text-xl font-semibold">Anggota BEM</h1>
      <p class="text-sm text-gray-600">
        Data untuk pengingat ulang tahun &amp; desain ucapan. Cukup nama lengkap, tanggal dan bulan lahir, serta jabatan —
        urutan ke-berapa dihitung otomatis dari ulang tahun yang paling dekat.
      </p>
    </div>

    <p v-if="loadError" class="rounded border border-red-300 bg-red-50 p-2 text-sm text-red-700">{{ loadError }}</p>

    <section v-if="auth.admin" class="space-y-3 rounded border bg-white p-4 text-sm">
      <h2 class="font-semibold">Tambah anggota BEM</h2>
      <form class="grid gap-3 sm:grid-cols-2 lg:grid-cols-12 lg:items-end" @submit.prevent="submit">
        <label class="lg:col-span-4">Nama lengkap
          <input
            v-model="form.full_name"
            required
            placeholder="Nama lengkap"
            class="mt-1 w-full rounded border px-2 py-1"
          />
        </label>
        <label class="lg:col-span-3">Jabatan
          <select v-model="form.position" class="mt-1 w-full rounded border px-2 py-1">
            <option v-for="(label, key) in BEM_POSITION_LABEL" :key="key" :value="key">{{ label }}</option>
          </select>
        </label>
        <label class="lg:col-span-1">Tanggal
          <select v-model.number="form.birth_day" class="mt-1 w-full rounded border px-2 py-1">
            <option v-for="d in dayOptions(form.birth_month)" :key="d" :value="d">{{ d }}</option>
          </select>
        </label>
        <label class="lg:col-span-2">Bulan
          <select v-model.number="form.birth_month" class="mt-1 w-full rounded border px-2 py-1">
            <option v-for="(label, idx) in MONTHS" :key="label" :value="idx + 1">{{ label }}</option>
          </select>
        </label>
        <div class="lg:col-span-2">
          <button
            type="submit"
            :disabled="creating"
            class="w-full rounded bg-gray-900 px-3 py-1.5 text-white disabled:opacity-50"
          >
            {{ creating ? 'Menyimpan...' : 'Tambah' }}
          </button>
        </div>
      </form>
      <p class="text-xs text-gray-500">Tahun lahir tidak diperlukan. Tanggal 29 Februari tetap didukung.</p>
    </section>

    <section class="space-y-3 rounded border bg-white p-4">
      <div class="flex flex-wrap items-baseline justify-between gap-2">
        <h2 class="font-semibold">Daftar anggota BEM ({{ members.length }})</h2>
        <span class="text-xs text-gray-500">Urutan dihitung dari ulang tahun terdekat hari ini</span>
      </div>
      <p v-if="loading" class="text-sm text-gray-500">Memuat...</p>
      <p v-else-if="ranked.length === 0" class="text-sm text-gray-500">Belum ada data anggota BEM.</p>
      <div v-else class="overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead class="border-b bg-gray-50 text-xs uppercase text-gray-500">
            <tr>
              <th class="px-2 py-2">Urutan</th>
              <th class="px-2 py-2">Nama lengkap</th>
              <th class="px-2 py-2">Jabatan</th>
              <th class="px-2 py-2">Tanggal lahir</th>
              <th v-if="auth.admin" class="px-2 py-2 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in ranked" :key="item.member.id" class="border-b align-middle last:border-b-0">
              <td class="px-2 py-2">
                <span class="inline-flex min-w-9 justify-center rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-700">
                  ke-{{ item.order }}
                </span>
              </td>
              <template v-if="editingId === item.member.id">
                <td class="px-2 py-2">
                  <input v-model="editForm.full_name" required class="w-full rounded border px-2 py-1" />
                </td>
                <td class="px-2 py-2">
                  <select v-model="editForm.position" class="w-full rounded border px-2 py-1">
                    <option v-for="(label, key) in BEM_POSITION_LABEL" :key="key" :value="key">{{ label }}</option>
                  </select>
                </td>
                <td class="px-2 py-2">
                  <div class="flex gap-1">
                    <select v-model.number="editForm.birth_day" class="rounded border px-2 py-1">
                      <option v-for="d in dayOptions(editForm.birth_month)" :key="d" :value="d">{{ d }}</option>
                    </select>
                    <select v-model.number="editForm.birth_month" class="rounded border px-2 py-1">
                      <option v-for="(label, idx) in MONTHS" :key="label" :value="idx + 1">{{ label }}</option>
                    </select>
                  </div>
                </td>
                <td v-if="auth.admin" class="whitespace-nowrap px-2 py-2 text-right">
                  <button
                    type="button"
                    class="rounded bg-gray-900 px-2 py-1 text-xs text-white"
                    @click="saveEdit(item.member.id)"
                  >
                    Simpan
                  </button>
                  <button type="button" class="ml-1 rounded border px-2 py-1 text-xs" @click="cancelEdit">Batal</button>
                </td>
              </template>
              <template v-else>
                <td class="px-2 py-2 font-medium">{{ item.member.full_name }}</td>
                <td class="px-2 py-2">{{ BEM_POSITION_LABEL[item.member.position] }}</td>
                <td class="px-2 py-2">{{ item.member.birth_day }} {{ MONTHS[item.member.birth_month - 1] }}</td>
                <td v-if="auth.admin" class="whitespace-nowrap px-2 py-2 text-right">
                  <button type="button" class="rounded border px-2 py-1 text-xs" @click="startEdit(item.member)">
                    Edit
                  </button>
                  <button
                    type="button"
                    class="ml-1 rounded border border-red-300 px-2 py-1 text-xs text-red-700"
                    @click="removeMember(item.member)"
                  >
                    Hapus
                  </button>
                </td>
              </template>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>
