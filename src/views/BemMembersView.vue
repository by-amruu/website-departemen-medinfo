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
import { BEM_POSITION_LABEL, bemPositionLabel } from '@/lib/labels'
import { errorMessage } from '@/lib/ui'
import { toastConfirm, toastError, toastSuccess } from '@/lib/toast'
import { useRowReveal } from '@/lib/motion'
import AppDialog from '@/components/AppDialog.vue'
import type { BemMember, BemPosition } from '@/lib/types'

const MONTHS = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
]

const auth = useAuthStore()
const today = wibToday()

const loading = ref(true)
const loadError = ref('')
const members = ref<BemMember[]>([])
const tbodyRef = ref<HTMLElement | null>(null)

const dialogOpen = ref(false)
const saving = ref(false)
const editingId = ref<string | null>(null)

const form = reactive({
  full_name: '',
  position: '' as BemPosition | '',
  birth_day: 1,
  birth_month: 1,
})

const ranked = computed(() => rankBemBirthdays(members.value, today))

const dialogTitle = computed(() => (editingId.value ? 'Edit anggota BEM' : 'Tambah anggota BEM'))

function dayOptions(month: number): number[] {
  return Array.from({ length: maxDayInMonth(month) }, (_, i) => i + 1)
}

function resetForm() {
  form.full_name = ''
  form.position = ''
  form.birth_day = 1
  form.birth_month = 1
}

watch(
  () => form.birth_month,
  (month) => {
    if (form.birth_day > maxDayInMonth(month)) form.birth_day = maxDayInMonth(month)
  },
)

watch(dialogOpen, (open) => {
  if (!open) editingId.value = null
})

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

function openCreate() {
  editingId.value = null
  resetForm()
  dialogOpen.value = true
}

function startEdit(member: BemMember) {
  editingId.value = member.id
  form.full_name = member.full_name
  form.position = member.position ?? ''
  form.birth_day = member.birth_day
  form.birth_month = member.birth_month
  dialogOpen.value = true
}

async function submit() {
  if (saving.value) return
  if (!form.full_name.trim()) {
    toastError('Jenenge durung diisi lho.')
    return
  }
  if (!form.position) {
    toastError('Jabatan-e durung dipilih.')
    return
  }
  saving.value = true
  const id = editingId.value
  const position = form.position
  try {
    if (id) {
      await updateBemMember(id, {
        full_name: form.full_name,
        position,
        birth_day: form.birth_day,
        birth_month: form.birth_month,
      })
      toastSuccess('Datane wis diowahi.')
    } else {
      const created = await createBemMember({
        full_name: form.full_name,
        position,
        birth_day: form.birth_day,
        birth_month: form.birth_month,
      })
      toastSuccess(`${created.full_name} wis ditambahi.`)
    }
    dialogOpen.value = false
    resetForm()
    await load()
  } catch (e) {
    toastError(errorMessage(e))
  } finally {
    saving.value = false
  }
}

function removeMember(member: BemMember) {
  toastConfirm({
    title: 'Hapus anggota kiye?',
    message: `Data "${member.full_name}" arep dicabut sekang katalog ultah.`,
    onConfirm: async () => {
      await deleteBemMember(member.id)
      await load()
      toastSuccess(`${member.full_name} wis dihapus.`)
    },
  })
}

useRowReveal(tbodyRef, () => ranked.value.map((item) => item.member.id).join('|'))

onMounted(load)
</script>

<template>
  <div class="space-y-8">
    <div data-reveal class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p class="eyebrow">Jenenge kanca-kanca</p>
        <h1 class="page-title mt-2">Anggota BEM</h1>
        <p class="lede mt-2">
          Kene panggone nyimpen jeneng kanca-kanca BEM ben gampang ngelingna ultah lan nyiapna desain
          ucapan. Cukup jeneng lengkap, jabatan, tanggal lan wulan lahir — urutane diitung dhewek sekang
          ultah sing paling cedhak.
        </p>
      </div>
      <button v-if="auth.admin" type="button" class="btn btn-primary" @click="openCreate">
        + Anggota
      </button>
    </div>

    <p v-if="loadError" class="notice-error">{{ loadError }}</p>

    <section data-reveal class="ledger pt-4">
      <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 class="section-title">Daftar anggota BEM</h2>
        <span class="num text-[11px] text-muted">{{ members.length }} wong · urut sekang ultah sing paling cedhak</span>
      </div>

      <p v-if="loading" class="eyebrow mt-4">Sabar, lagi dimuat...</p>
      <p v-else-if="ranked.length === 0" class="mt-4 text-sm text-muted">Urung ana data anggota BEM.</p>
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
          <tbody ref="tbodyRef">
            <tr v-for="item in ranked" :key="item.member.id" data-row>
              <td class="whitespace-nowrap">
                <span class="num text-xs text-navy">ke-{{ item.order }}</span>
              </td>
              <td class="font-medium">{{ item.member.full_name }}</td>
              <td class="whitespace-nowrap" :class="item.member.position ? 'text-ink-soft' : 'text-muted'">
                {{ bemPositionLabel(item.member.position) }}
              </td>
              <td class="whitespace-nowrap">{{ item.member.birth_day }} {{ MONTHS[item.member.birth_month - 1] }}</td>
              <td v-if="auth.admin" class="whitespace-nowrap text-right">
                <div class="inline-flex gap-2">
                  <button type="button" class="btn btn-quiet btn-sm" @click="startEdit(item.member)">Edit</button>
                  <button type="button" class="btn btn-danger btn-sm" @click="removeMember(item.member)">Hapus</button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <AppDialog
      v-model:open="dialogOpen"
      eyebrow="Jenenge kanca-kanca"
      :title="dialogTitle"
      :icon="editingId ? '✎' : '+'"
      :description="
        editingId
          ? 'Owahi datane ning kene. Urutan ultah-e bakal diitung maning dhewek.'
          : 'Isi jeneng lengkap, jabatan, tanggal lan wulan lahir bae. Taun lahir ora usah nganggo.'
      "
    >
      <form class="space-y-5" @submit.prevent="submit">
        <div class="grid grid-cols-2 gap-x-5 gap-y-4 sm:grid-cols-4">
          <label class="col-span-2 sm:col-span-4">
            <span class="field-label">Nama lengkap</span>
            <input v-model="form.full_name" required placeholder="Jenenge sapa?" class="input" />
          </label>
          <label class="col-span-2">
            <span class="field-label">Jabatan</span>
            <select v-model="form.position" required class="input">
              <option value="" disabled>Pilih jabatan</option>
              <option v-for="(label, key) in BEM_POSITION_LABEL" :key="key" :value="key">{{ label }}</option>
            </select>
          </label>
          <label>
            <span class="field-label">Tanggal</span>
            <select v-model.number="form.birth_day" class="input">
              <option v-for="d in dayOptions(form.birth_month)" :key="d" :value="d">{{ d }}</option>
            </select>
          </label>
          <label>
            <span class="field-label">Bulan</span>
            <select v-model.number="form.birth_month" class="input">
              <option v-for="(label, idx) in MONTHS" :key="label" :value="idx + 1">{{ label }}</option>
            </select>
          </label>
        </div>
        <p class="text-xs text-muted">Tanggal 29 Februari ya aman, tetep bisa kok.</p>
        <div class="flex gap-2 pt-1">
          <button type="button" class="btn btn-quiet flex-1" @click="dialogOpen = false">Batal</button>
          <button type="submit" class="btn btn-primary flex-1" :disabled="saving">
            {{ saving ? 'Lagi disimpen...' : editingId ? 'Simpen owahan-e' : 'Tambah bae' }}
          </button>
        </div>
      </form>
    </AppDialog>
  </div>
</template>
