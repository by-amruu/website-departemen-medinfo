<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { listBemMembers, updateBemMember } from '@/lib/services/bemMembers'
import { wibToday, formatDayMonthId } from '@/lib/domain/dates'
import { rankBemBirthdays, type RankedBirthday } from '@/lib/domain/bemBirthdays'
import { bemPositionLabel } from '@/lib/labels'
import { errorMessage } from '@/lib/ui'
import { toastError, toastSuccess } from '@/lib/toast'
import { useRowReveal } from '@/lib/motion'
import type { BemMember } from '@/lib/types'

const auth = useAuthStore()
const today = wibToday()
const currentYear = Number(today.slice(0, 4))

const loading = ref(true)
const loadError = ref('')
const busyId = ref<string | null>(null)
const members = ref<BemMember[]>([])
const listRef = ref<HTMLElement | null>(null)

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
        ? `Tanda selesai desain ${item.member.full_name} dibatalkan.`
        : `Desain ucapan ${item.member.full_name} ditandai selesai untuk ${currentYear}.`,
    )
    await load()
  } catch (e) {
    toastError(errorMessage(e))
  } finally {
    busyId.value = null
  }
}

useRowReveal(listRef, () => ranked.value.map((item) => item.member.id).join('|'))

onMounted(load)
</script>

<template>
  <div class="space-y-8">
    <div data-reveal class="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p class="eyebrow">BEM · {{ currentYear }}</p>
        <h1 class="page-title mt-2">Ulang Tahun Anggota BEM</h1>
        <p class="lede mt-2">
          Urutannya dihitung otomatis dari ulang tahun yang paling dekat dengan hari ini. Yang berulang tahun hari ini muncul paling atas.
        </p>
      </div>
      <RouterLink v-if="auth.admin" to="/anggota" class="btn btn-quiet btn-sm">
        Ubah data anggota
      </RouterLink>
    </div>

    <p v-if="loadError" class="notice-error">{{ loadError }}</p>

    <section data-reveal class="ledger pt-4">
      <div class="flex flex-wrap items-baseline justify-between gap-2">
        <h2 class="section-title">Ulang tahun anggota</h2>
        <span class="num text-[11px] text-muted">{{ ranked.length }} orang</span>
      </div>

      <p v-if="loading" class="eyebrow mt-4">Sebentar, lagi dimuat...</p>
      <p v-else-if="ranked.length === 0" class="mt-4 text-sm text-muted">
        Belum ada data ulang tahun anggota BEM. Tambahkan dulu di halaman
        <RouterLink v-if="auth.admin" to="/anggota" class="link">Anggota BEM</RouterLink>.
      </p>
      <ol v-else ref="listRef" class="mt-4">
        <li
          v-for="item in ranked"
          :key="item.member.id"
          data-row
          class="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b border-rule py-4 last:border-b-0"
        >
          <div class="flex min-w-0 flex-1 items-baseline gap-4">
            <span
              class="num w-12 shrink-0 text-[11px]"
              :class="item.design_done ? 'text-muted' : 'text-navy'"
            >
              ke-{{ item.order }}
            </span>
            <div class="min-w-0">
              <div
                class="text-base font-medium tracking-tight sm:text-lg"
                :class="item.design_done ? 'text-muted line-through decoration-rule decoration-1' : ''"
              >
                {{ item.member.full_name }}
              </div>
              <div class="eyebrow mt-1">
                {{ bemPositionLabel(item.member.position) }}
                <template v-if="item.design_done"> · Desain {{ currentYear }} selesai</template>
              </div>
            </div>
          </div>

          <div class="flex items-center gap-5 sm:gap-7">
            <div class="text-right">
              <div
                class="num text-lg font-medium tracking-tight sm:text-xl"
                :class="item.design_done ? 'text-muted' : 'text-ink'"
              >
                {{ formatDayMonthId(item.member.birth_month, item.member.birth_day) }}
              </div>
              <div
                class="eyebrow mt-0.5"
                :class="item.days_until === 0 && !item.design_done ? 'eyebrow-navy' : ''"
              >
                {{ countdownLabel(item.days_until) }}
              </div>
            </div>
            <button
              v-if="auth.admin"
              type="button"
              :disabled="busyId === item.member.id"
              class="btn btn-sm"
              :class="item.design_done ? 'btn-quiet' : 'btn-outline'"
              @click="toggleDesignDone(item)"
            >
              {{
                busyId === item.member.id
                  ? 'Memproses...'
                  : item.design_done
                    ? 'Batalkan'
                    : 'Tandai selesai'
              }}
            </button>
          </div>
        </li>
      </ol>
    </section>
  </div>
</template>
