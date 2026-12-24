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
  <div class="space-y-8">
    <div>
      <p class="eyebrow">Katalog BEM</p>
      <h1 class="page-title mt-2">Anggota BEM</h1>
      <p class="lede mt-2">
        Data untuk pengingat ulang tahun &amp; desain ucapan. Cukup nama lengkap, tanggal dan bulan lahir, serta
        jabatan — urutan ke-berapa dihitung otomatis dari ulang tahun yang paling dekat.
      </p>
    </div>

    <p v-if="loadError" class="notice-error">{{ loadError }}</p>

    <section v-if="auth.admin" class="ledger space-y-4 pt-4">
      <h2 class="section-title">Tambah anggota BEM</h2>
      <form class="grid gap-x-5 gap-y-4 sm:grid-cols-2 lg:grid-cols-12" @submit.prevent="submit">
        <label class="sm:col-span-2 lg:col-span-4">
          <span class="field-label">Nama lengkap</span>
          <input v-model="form.full_name" required placeholder="Nama lengkap" class="input" />
        </label>
        <label class="lg:col-span-3">
          <span class="field-label">Jabatan</span>
          <select v-model="form.position" class="input">
            <option v-for="(label, key) in BEM_POSITION_LABEL" :key="key" :value="key">{{ label }}</option>
          </select>
        </label>
        <label class="lg:col-span-1">
          <span class="field-label">Tanggal</span>
          <select v-model.number="form.birth_day" class="input">
            <option v-for="d in dayOptions(form.birth_month)" :key="d" :value="d">{{ d }}</option>
          </select>
        </label>
        <label class="lg:col-span-2">
          <span class="field-label">Bulan</span>
          <select v-model.number="form.birth_month" class="input">
            <option v-for="(label, idx) in MONTHS" :key="label" :value="idx + 1">{{ label }}</option>
          </select>
        </label>
        <div class="flex items-end lg:col-span-2">
          <button type="submit" :disabled="creating" class="btn btn-primary w-full">
            {{ creating ? 'Menyimpan...' : 'Tambah' }}
          </button>
        </div>
      </form>
      <p class="text-xs text-muted">Tahun lahir tidak diperlukan. Tanggal 29 Februari tetap didukung.</p>
    </section>

    <section class="ledger pt-4">
      <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 class="section-title">Daftar anggota BEM</h2>
        <span class="num text-[11px] text-muted">{{ members.length }} anggota · diurutkan dari ulang tahun terdekat</span>
      </div>

      <p v-if="loading" class="eyebrow mt-4">Memuat...</p>
      <p v-else-if="ranked.length === 0" class="mt-4 text-sm text-muted">Belum ada data anggota BEM.</p>
      <div v-else class="mt-4 overflow-x-auto">
        <table class="data-table">
          <thead>
            <tr>
              <th>Urutan</th>
              <th>Nama lengkap</th>
              <th>Jabatan</th>
              <th>Tanggal lahir</th>
              <th v-if="auth.admin" class="text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in ranked" :key="item.member.id">
              <td class="whitespace-nowrap">
                <span class="num text-xs text-navy">ke-{{ item.order }}</span>
              </td>
              <template v-if="editingId === item.member.id">
                <td>
                  <input v-model="editForm.full_name" aria-label="Nama lengkap" class="input min-w-48" />
                </td>
                <td>
                  <select v-model="editForm.position" aria-label="Jabatan" class="input min-w-44">
                    <option v-for="(label, key) in BEM_POSITION_LABEL" :key="key" :value="key">{{ label }}</option>
                  </select>
                </td>
                <td>
                  <div class="flex gap-2">
                    <select v-model.number="editForm.birth_day" aria-label="Tanggal lahir" class="input w-20">
                      <option v-for="d in dayOptions(editForm.birth_month)" :key="d" :value="d">{{ d }}</option>
                    </select>
                    <select v-model.number="editForm.birth_month" aria-label="Bulan lahir" class="input w-36">
                      <option v-for="(label, idx) in MONTHS" :key="label" :value="idx + 1">{{ label }}</option>
                    </select>
                  </div>
                </td>
                <td v-if="auth.admin" class="whitespace-nowrap text-right">
                  <div class="inline-flex gap-2">
                    <button type="button" class="btn btn-primary btn-sm" @click="saveEdit(item.member.id)">Simpan</button>
                    <button type="button" class="btn btn-quiet btn-sm" @click="cancelEdit">Batal</button>
                  </div>
                </td>
              </template>
              <template v-else>
                <td class="font-medium">{{ item.member.full_name }}</td>
                <td class="whitespace-nowrap text-ink-soft">{{ BEM_POSITION_LABEL[item.member.position] }}</td>
                <td class="whitespace-nowrap">{{ item.member.birth_day }} {{ MONTHS[item.member.birth_month - 1] }}</td>
                <td v-if="auth.admin" class="whitespace-nowrap text-right">
                  <div class="inline-flex gap-2">
                    <button type="button" class="btn btn-quiet btn-sm" @click="startEdit(item.member)">Edit</button>
                    <button type="button" class="btn btn-danger btn-sm" @click="removeMember(item.member)">Hapus</button>
                  </div>
                </td>
              </template>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>
