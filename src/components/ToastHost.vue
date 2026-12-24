<script setup lang="ts">
import { computed } from 'vue'
import { dismissToast, runToastConfirm, toasts, type ToastItem } from '@/lib/toast'

const centerToasts = computed(() => toasts.filter((t) => t.type === 'confirm' || t.center))
const responseToasts = computed(() => toasts.filter((t) => t.type !== 'confirm' && !t.center))

interface CenterTone {
  top: string
  iconBg: string
  icon: string
  eyebrow: string
  confirmBtn: string
}

function centerTone(t: ToastItem): CenterTone {
  if (t.type === 'confirm') {
    if (t.tone === 'primary') {
      return {
        top: 'border-t-navy',
        iconBg: 'bg-navy text-white',
        icon: '→',
        eyebrow: 'eyebrow eyebrow-navy',
        confirmBtn: 'btn-primary',
      }
    }
    return {
      top: 'border-t-alert',
      iconBg: 'bg-alert text-white',
      icon: '!',
      eyebrow: 'eyebrow',
      confirmBtn: 'btn-danger-solid',
    }
  }
  if (t.type === 'error') {
    return {
      top: 'border-t-alert',
      iconBg: 'bg-alert text-white',
      icon: '!',
      eyebrow: 'eyebrow eyebrow-alert',
      confirmBtn: '',
    }
  }
  if (t.type === 'success') {
    return {
      top: 'border-t-navy',
      iconBg: 'bg-navy text-white',
      icon: '✓',
      eyebrow: 'eyebrow eyebrow-navy',
      confirmBtn: '',
    }
  }
  return {
    top: 'border-t-ink',
    iconBg: 'bg-ink text-white',
    icon: 'i',
    eyebrow: 'eyebrow',
    confirmBtn: '',
  }
}

function centerEyebrow(t: ToastItem): string {
  if (t.type === 'confirm') return 'Konfirmasi dulu ya'
  if (t.type === 'success') return 'Berhasil'
  if (t.type === 'error') return 'Ada yang salah'
  return 'Informasi'
}

function dismissTransientCenter() {
  for (const t of centerToasts.value) {
    if (t.type !== 'confirm') dismissToast(t.id)
  }
}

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
  <!-- Pop-up tengah layar: konfirmasi aksi & respon terpusat (mis. berhasil masuk) -->
  <div
    v-if="centerToasts.length > 0"
    class="fixed inset-0 z-[70] flex items-center justify-center overflow-y-auto bg-ink/50 p-4"
    @click.self="dismissTransientCenter"
  >
    <div class="w-full max-w-md space-y-3">
      <div
        v-for="t in centerToasts"
        :key="t.id"
        class="toast-pop border border-ink border-t-[5px] bg-paper p-6"
        :class="centerTone(t).top"
        :role="t.type === 'confirm' ? 'alertdialog' : 'status'"
        :aria-modal="t.type === 'confirm' ? 'true' : undefined"
        :aria-label="t.title ?? centerEyebrow(t)"
      >
        <!-- Konfirmasi (hapus / keluar) -->
        <template v-if="t.type === 'confirm'">
          <div class="flex items-start gap-4">
            <span
              class="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center font-mono text-sm font-semibold"
              :class="centerTone(t).iconBg"
              aria-hidden="true"
            >
              {{ centerTone(t).icon }}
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
              class="btn flex-1"
              :class="centerTone(t).confirmBtn"
              :disabled="t.busy"
              @click="runToastConfirm(t)"
            >
              {{ t.busy ? 'Sebentar...' : (t.confirmLabel ?? 'Ya, hapus') }}
            </button>
          </div>
        </template>

        <!-- Respon terpusat -->
        <template v-else>
          <div class="flex items-start gap-4">
            <span
              class="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center font-mono text-sm font-semibold"
              :class="centerTone(t).iconBg"
              aria-hidden="true"
            >
              {{ centerTone(t).icon }}
            </span>
            <div class="min-w-0 flex-1">
              <p :class="centerTone(t).eyebrow">{{ centerEyebrow(t) }}</p>
              <p class="mt-1 text-xl font-semibold leading-snug tracking-tight text-ink">{{ t.message }}</p>
            </div>
          </div>
          <div class="mt-6 flex justify-end">
            <button type="button" class="btn btn-primary" @click="dismissToast(t.id)">Siap</button>
          </div>
        </template>
      </div>
    </div>
  </div>

  <!-- Respon aksi (sukses/gagal/info) di kanan bawah -->
  <div
    class="pointer-events-none fixed inset-x-0 bottom-0 z-[60] flex flex-col items-end gap-2 p-4 sm:left-auto sm:w-96"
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
