<script setup lang="ts">
import { computed } from 'vue'
import { dismissToast, runToastConfirm, toasts } from '@/lib/toast'

const confirmToasts = computed(() => toasts.filter((t) => t.type === 'confirm'))
const responseToasts = computed(() => toasts.filter((t) => t.type !== 'confirm'))

function responseStyle(type: string) {
  if (type === 'error') {
    return { card: 'border-red-200 bg-red-50', badge: 'bg-red-600', icon: '!' }
  }
  if (type === 'success') {
    return { card: 'border-emerald-200 bg-emerald-50', badge: 'bg-emerald-600', icon: '✓' }
  }
  return { card: 'border-slate-200 bg-white', badge: 'bg-slate-700', icon: 'i' }
}
</script>

<template>
  <!-- Pop-up konfirmasi di tengah layar -->
  <div
    v-if="confirmToasts.length > 0"
    class="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/40 p-4 backdrop-blur-[1px]"
  >
    <div class="w-full max-w-sm space-y-3">
      <div
        v-for="t in confirmToasts"
        :key="t.id"
        class="toast-pop rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl shadow-slate-900/20"
        role="alertdialog"
        aria-modal="true"
        :aria-label="t.title ?? 'Konfirmasi'"
      >
        <div class="flex items-start gap-3">
          <span
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-100 text-red-600"
            aria-hidden="true"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" class="h-5 w-5">
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M12 9v4m0 4h.01M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0Z"
              />
            </svg>
          </span>
          <div class="min-w-0 flex-1">
            <h2 class="text-base font-semibold text-slate-900">{{ t.title }}</h2>
            <p v-if="t.message" class="mt-1 text-sm leading-relaxed text-slate-600">{{ t.message }}</p>
          </div>
        </div>
        <div class="mt-5 flex gap-2">
          <button
            type="button"
            class="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
            :disabled="t.busy"
            @click="dismissToast(t.id)"
          >
            {{ t.cancelLabel ?? 'Batal' }}
          </button>
          <button
            type="button"
            class="flex-1 rounded-xl bg-red-600 px-3 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-red-700 disabled:opacity-50"
            :disabled="t.busy"
            @click="runToastConfirm(t)"
          >
            {{ t.busy ? 'Memproses...' : (t.confirmLabel ?? 'Ya, hapus') }}
          </button>
        </div>
      </div>
    </div>
  </div>

  <!-- Respon aksi (sukses/gagal/info) di kanan bawah -->
  <div
    class="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex flex-col items-end gap-2 p-4 sm:left-auto sm:w-96"
    aria-live="polite"
  >
    <div
      v-for="t in responseToasts"
      :key="t.id"
      class="toast-slide pointer-events-auto w-full rounded-xl border p-3 text-sm shadow-lg shadow-slate-900/10"
      :class="responseStyle(t.type).card"
      :role="t.type === 'error' ? 'alert' : 'status'"
    >
      <div class="flex items-start gap-2">
        <span
          class="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold text-white"
          :class="responseStyle(t.type).badge"
          aria-hidden="true"
        >
          {{ responseStyle(t.type).icon }}
        </span>
        <p class="flex-1 text-slate-800">{{ t.message }}</p>
        <button
          type="button"
          class="-mr-1 -mt-1 rounded p-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          aria-label="Tutup notifikasi"
          @click="dismissToast(t.id)"
        >
          ×
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.toast-pop {
  animation: toast-pop-in 160ms ease-out;
}

.toast-slide {
  animation: toast-slide-in 180ms ease-out;
}

@keyframes toast-pop-in {
  from {
    opacity: 0;
    transform: translateY(8px) scale(0.96);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@keyframes toast-slide-in {
  from {
    opacity: 0;
    transform: translateX(16px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}
</style>
