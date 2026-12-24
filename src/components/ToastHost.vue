<script setup lang="ts">
import { dismissToast, runToastConfirm, toasts } from '@/lib/toast'

function bannerStyle(type: string) {
  if (type === 'error') return { border: 'border-red-200', badge: 'bg-red-600', icon: '!' }
  if (type === 'success') return { border: 'border-emerald-200', badge: 'bg-emerald-600', icon: '✓' }
  return { border: 'border-slate-200', badge: 'bg-slate-700', icon: 'i' }
}
</script>

<template>
  <div
    class="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex flex-col items-end gap-2 p-4 sm:left-auto sm:w-96"
    aria-live="polite"
  >
    <div
      v-for="t in toasts"
      :key="t.id"
      class="pointer-events-auto w-full rounded-xl border bg-white p-3 text-sm shadow-lg shadow-slate-900/10"
      :class="t.type === 'confirm' ? 'border-slate-300' : bannerStyle(t.type).border"
      :role="t.type === 'confirm' ? 'alertdialog' : 'status'"
      :aria-label="t.type === 'confirm' ? (t.title ?? 'Konfirmasi') : undefined"
    >
      <template v-if="t.type === 'confirm'">
        <div class="font-semibold text-slate-900">{{ t.title }}</div>
        <p v-if="t.message" class="mt-1 text-slate-600">{{ t.message }}</p>
        <div class="mt-3 flex justify-end gap-2">
          <button
            type="button"
            class="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
            :disabled="t.busy"
            @click="dismissToast(t.id)"
          >
            {{ t.cancelLabel ?? 'Batal' }}
          </button>
          <button
            type="button"
            class="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-red-700 disabled:opacity-50"
            :disabled="t.busy"
            @click="runToastConfirm(t)"
          >
            {{ t.busy ? 'Memproses...' : (t.confirmLabel ?? 'Ya, hapus') }}
          </button>
        </div>
      </template>
      <template v-else>
        <div class="flex items-start gap-2">
          <span
            class="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white"
            :class="bannerStyle(t.type).badge"
            aria-hidden="true"
          >
            {{ bannerStyle(t.type).icon }}
          </span>
          <p class="flex-1 text-slate-800">{{ t.message }}</p>
          <button
            type="button"
            class="-mr-1 -mt-1 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Tutup notifikasi"
            @click="dismissToast(t.id)"
          >
            ×
          </button>
        </div>
      </template>
    </div>
  </div>
</template>
