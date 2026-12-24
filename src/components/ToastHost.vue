<script setup lang="ts">
import { computed } from 'vue'
import { dismissToast, runToastConfirm, toasts } from '@/lib/toast'

const confirmToasts = computed(() => toasts.filter((t) => t.type === 'confirm'))
const responseToasts = computed(() => toasts.filter((t) => t.type !== 'confirm'))

function responseTone(type: string) {
  if (type === 'error') {
    return { bar: 'border-l-alert', badge: 'bg-alert text-white', icon: '!' }
  }
  if (type === 'success') {
    return { bar: 'border-l-navy', badge: 'bg-navy text-white', icon: '✓' }
  }
  return { bar: 'border-l-ink', badge: 'bg-ink text-white', icon: 'i' }
}
</script>

<template>
  <!-- Pop-up konfirmasi di tengah layar -->
  <div
    v-if="confirmToasts.length > 0"
    class="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-ink/50 p-4"
  >
    <div class="w-full max-w-md space-y-3">
      <div
        v-for="t in confirmToasts"
        :key="t.id"
        class="toast-pop border border-ink border-t-[5px] border-t-navy bg-paper p-6"
        role="alertdialog"
        aria-modal="true"
        :aria-label="t.title ?? 'Konfirmasi'"
      >
        <div class="flex items-start gap-4">
          <span
            class="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center bg-alert text-sm font-semibold text-white"
            aria-hidden="true"
          >
            !
          </span>
          <div class="min-w-0 flex-1">
            <p class="eyebrow">Konfirmasi</p>
            <h2 class="mt-1 text-xl font-semibold leading-tight tracking-tight text-ink">{{ t.title }}</h2>
            <p v-if="t.message" class="mt-2 text-sm leading-relaxed text-ink-soft">{{ t.message }}</p>
          </div>
        </div>
        <div class="mt-6 flex gap-2">
          <button
            type="button"
            class="btn btn-quiet flex-1"
            :disabled="t.busy"
            @click="dismissToast(t.id)"
          >
            {{ t.cancelLabel ?? 'Batal' }}
          </button>
          <button
            type="button"
            class="btn btn-danger-solid flex-1"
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
      class="toast-slide pointer-events-auto w-full border border-rule border-l-[3px] bg-white p-3 text-sm"
      :class="responseTone(t.type).bar"
      :role="t.type === 'error' ? 'alert' : 'status'"
    >
      <div class="flex items-start gap-2.5">
        <span
          class="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center font-mono text-[11px] font-semibold"
          :class="responseTone(t.type).badge"
          aria-hidden="true"
        >
          {{ responseTone(t.type).icon }}
        </span>
        <p class="flex-1 leading-snug text-ink">{{ t.message }}</p>
        <button
          type="button"
          class="-mr-1 -mt-1 p-1 text-muted transition-colors hover:text-ink"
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
  animation: toast-pop-in 150ms ease-out;
}

.toast-slide {
  animation: toast-slide-in 180ms ease-out;
}

@keyframes toast-pop-in {
  from {
    opacity: 0;
    transform: translateY(6px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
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
