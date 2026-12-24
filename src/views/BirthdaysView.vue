<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { listBemMembers, updateBemMember } from '@/lib/services/bemMembers'
import { wibToday, formatDayMonthId } from '@/lib/domain/dates'
import { rankBemBirthdays, type RankedBirthday } from '@/lib/domain/bemBirthdays'
import { BEM_POSITION_LABEL } from '@/lib/labels'
import { errorMessage } from '@/lib/ui'
import { toastError, toastSuccess } from '@/lib/toast'
import type { BemMember } from '@/lib/types'

const auth = useAuthStore()
const today = wibToday()
const currentYear = Number(today.slice(0, 4))

const loading = ref(true)
const loadError = ref('')
const busyId = ref<string | null>(null)
const members = ref<BemMember[]>([])

const ranked = computed(() => rankBemBirthdays(members.value, today))

function countdownLabel(daysUntil: number): string {
  if (daysUntil === 0) return 'Hari ini!'
  if (daysUntil === 1) return 'Besok'
  return `${daysUntil} hari lagi`
}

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

async function toggleDesignDone(item: RankedBirthday) {
  if (busyId.value) return
  busyId.value = item.member.id
  try {
    const nextYear = item.design_done ? null : currentYear
    await updateBemMember(item.member.id, { design_done_year: nextYear })
    toastSuccess(
      item.design_done
        ? `Tanda desain selesai ${item.member.full_name} dibatalkan.`
        : `Desain ucapan ${item.member.full_name} ditandai selesai untuk ${currentYear}.`,
    )
    await load()
  } catch (e) {
    toastError(errorMessage(e))
  } finally {
    busyId.value = null
  }
}

onMounted(load)
</script>

<template>
  <div class="space-y-6">
    <div>
      <h1 class="text-xl font-semibold">Ulang Tahun Anggota BEM</h1>
      <p class="text-sm text-gray-600">
        Urutan ke-berapa dihitung otomatis dari ulang tahun yang paling dekat dengan hari ini ({{ currentYear }}).
      </p>
    </div>

    <p v-if="loadError" class="rounded border border-red-300 bg-red-50 p-2 text-sm text-red-700">{{ loadError }}</p>

    <section class="space-y-3 rounded border bg-white p-4">
      <div class="flex flex-wrap items-baseline justify-between gap-2">
        <h2 class="font-semibold">Daftar ulang tahun ({{ ranked.length }} anggota)</h2>
        <RouterLink v-if="auth.admin" to="/anggota" class="text-xs underline">Kelola data di Anggota BEM</RouterLink>
      </div>

      <p v-if="loading" class="text-sm text-gray-500">Memuat...</p>
      <p v-else-if="ranked.length === 0" class="text-sm text-gray-500">
        Belum ada data anggota BEM. Tambahkan lewat halaman
        <RouterLink v-if="auth.admin" to="/anggota" class="underline">Anggota BEM</RouterLink>.
      </p>
      <ul v-else class="divide-y text-sm">
        <li
          v-for="item in ranked"
          :key="item.member.id"
          class="flex flex-wrap items-center justify-between gap-3 py-3"
        >
          <div class="flex min-w-0 items-start gap-3">
            <span class="mt-0.5 inline-flex min-w-12 justify-center rounded-full bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-700">
              ke-{{ item.order }}
            </span>
            <div class="min-w-0">
              <div class="font-medium">
                {{ item.member.full_name }}
                <span class="ml-1 rounded bg-gray-100 px-2 py-0.5 text-xs font-normal text-gray-600">
                  {{ BEM_POSITION_LABEL[item.member.position] }}
                </span>
              </div>
              <div class="text-xs text-gray-500">
                {{ formatDayMonthId(item.member.birth_month, item.member.birth_day) }} ·
                <span :class="item.days_until === 0 ? 'font-semibold text-green-700' : ''">
                  {{ countdownLabel(item.days_until) }}
                </span>
                <span v-if="item.design_done" class="ml-1 rounded bg-emerald-50 px-1.5 py-0.5 font-medium text-emerald-700">
                  Desain {{ currentYear }} selesai
                </span>
              </div>
            </div>
          </div>
          <button
            v-if="auth.admin"
            type="button"
            :disabled="busyId === item.member.id"
            class="rounded border px-3 py-1 text-xs disabled:opacity-50"
            :class="item.design_done ? '' : 'border-emerald-300 text-emerald-700'"
            @click="toggleDesignDone(item)"
          >
            {{
              busyId === item.member.id
                ? 'Memproses...'
                : item.design_done
                  ? 'Batalkan tanda'
                  : 'Tandai desain selesai'
            }}
          </button>
        </li>
      </ul>
    </section>
  </div>
</template>
