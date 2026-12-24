<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import gsap from 'gsap'
import { useAuthStore } from '@/stores/auth'
import { isSupabaseConfigured } from '@/lib/supabase'
import { errorMessage } from '@/lib/ui'
import { toastError, toastSuccess } from '@/lib/toast'
import { formatDateId, wibToday } from '@/lib/domain/dates'
import { prefersReducedMotion } from '@/lib/motion'

const auth = useAuthStore()
const router = useRouter()
const today = wibToday()
const email = ref('')
const password = ref('')

const leftPanel = ref<HTMLElement | null>(null)
const headline = ref<HTMLElement | null>(null)
let ctx: gsap.Context | null = null
let quickX: ((value: number) => void) | null = null
let quickY: ((value: number) => void) | null = null

onMounted(() => {
  if (prefersReducedMotion()) return
  ctx = gsap.context(() => {
    const tl = gsap.timeline({ defaults: { ease: 'power3.out' } })
    tl.fromTo(
      '[data-login-logo]',
      { opacity: 0, x: -14 },
      { opacity: 1, x: 0, duration: 0.5 },
    )
      .fromTo('[data-login-kicker]', { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: 0.45 }, 0.08)
      .fromTo(
        '[data-login-line]',
        { yPercent: 112 },
        { yPercent: 0, duration: 0.8, stagger: 0.09 },
        0.1,
      )
      .fromTo(
        '[data-login-meta] > *',
        { opacity: 0, y: 12 },
        { opacity: 1, y: 0, duration: 0.45, stagger: 0.07 },
        0.36,
      )
      .fromTo(
        '[data-login-intro] > *',
        { opacity: 0, y: 14 },
        { opacity: 1, y: 0, duration: 0.5, stagger: 0.07 },
        0.16,
      )
      .fromTo(
        '[data-login-form] > *',
        { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: 0.5, stagger: 0.07 },
        0.28,
      )

    if (headline.value) {
      quickX = gsap.quickTo(headline.value, 'x', { duration: 0.6, ease: 'power3.out' })
      quickY = gsap.quickTo(headline.value, 'y', { duration: 0.6, ease: 'power3.out' })
    }
  })
})

function onLeftMove(e: PointerEvent) {
  if (!quickX || !quickY || e.pointerType === 'touch' || !leftPanel.value) return
  const rect = leftPanel.value.getBoundingClientRect()
  const nx = (e.clientX - rect.left) / rect.width - 0.5
  const ny = (e.clientY - rect.top) / rect.height - 0.5
  quickX(nx * 10)
  quickY(ny * 8)
}

function onLeftLeave() {
  quickX?.(0)
  quickY?.(0)
}

onBeforeUnmount(() => {
  ctx?.revert()
  ctx = null
})

async function submit() {
  try {
    await auth.signIn(email.value, password.value)
    toastSuccess(`Halo, ${auth.profile?.name ?? 'kanca'}! Wis mlebu.`, { center: true })
    await router.push('/')
  } catch (e) {
    toastError(errorMessage(e))
  }
}
</script>

<template>
  <main class="grid min-h-screen bg-paper text-ink lg:grid-cols-12">
    <!-- Panel kiri: pernyataan editorial -->
    <section
      ref="leftPanel"
      class="flex flex-col justify-between border-b border-ink px-6 py-8 sm:px-10 lg:col-span-7 lg:border-b-0 lg:border-r lg:px-14 lg:py-12"
      @pointermove="onLeftMove"
      @pointerleave="onLeftLeave"
    >
      <div data-login-logo class="flex items-center gap-3">
        <img
          src="/logo-bem.png"
          alt="Logo BEM"
          width="40"
          height="40"
          class="h-10 w-10 shrink-0 object-cover mix-blend-multiply"
        />
        <span class="eyebrow">BEM · Departemen Media dan Informasi</span>
      </div>

      <div class="py-12 lg:py-0">
        <p data-login-kicker class="eyebrow mb-5">Kanggo kanca-kanca internal bae</p>
        <h1
          ref="headline"
          class="text-[clamp(2.5rem,6vw,4.75rem)] font-semibold leading-[0.95] tracking-[-0.04em]"
        >
          <span class="-mb-[0.1em] block overflow-hidden pb-[0.1em]">
            <span data-login-line class="block">Departemen</span>
          </span>
          <span class="-mb-[0.1em] block overflow-hidden pb-[0.1em]">
            <span data-login-line class="block">Media dan</span>
          </span>
          <span class="-mb-[0.1em] block overflow-hidden pb-[0.1em]">
            <span data-login-line class="block">Informasi</span>
          </span>
        </h1>
      </div>

      <div class="border-t border-ink pt-4">
        <dl data-login-meta class="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
          <div>
            <dt class="eyebrow">Hari ini</dt>
            <dd class="num mt-1 text-xs">{{ formatDateId(today) }} · WIB</dd>
          </div>
          <div>
            <dt class="eyebrow">Akses</dt>
            <dd class="mt-1 text-xs">Mung pengurus</dd>
          </div>
          <div>
            <dt class="eyebrow">Akun</dt>
            <dd class="mt-1 text-xs">Sekang admin</dd>
          </div>
        </dl>
      </div>
    </section>

    <!-- Panel kanan: form masuk -->
    <section class="flex items-center px-6 py-12 sm:px-10 lg:col-span-5 lg:px-14">
      <div class="w-full max-w-sm">
        <div data-login-intro>
          <p class="eyebrow">Mlebu</p>
          <h2 class="mt-2 text-2xl font-semibold leading-tight tracking-tight">
            Halo, wis teka maning.
          </h2>
          <p class="lede mt-2 text-sm">
            Lebokna email karo kata sandine sampeyan — sing wis diwenehna admin kae lho.
          </p>
        </div>

        <p v-if="!isSupabaseConfigured" class="notice-error mt-5">
          Supabase-e urung disetel. Isi VITE_SUPABASE_URL karo VITE_SUPABASE_ANON_KEY ning .env, terus
          restart dev server-e ya.
        </p>

        <form data-login-form class="mt-8 space-y-6" @submit.prevent="submit">
          <label class="block">
            <span class="field-label">Email</span>
            <input
              v-model="email"
              type="email"
              required
              autocomplete="email"
              placeholder="nama@email.com"
              class="input"
            />
          </label>
          <label class="block">
            <span class="field-label">Kata sandi</span>
            <input
              v-model="password"
              type="password"
              required
              autocomplete="current-password"
              placeholder="••••••••"
              class="input"
            />
          </label>
          <button type="submit" :disabled="auth.loading" class="btn btn-primary w-full">
            {{ auth.loading ? 'Lagi diproses...' : 'Mlebu' }}
          </button>
        </form>
      </div>
    </section>
  </main>
</template>
