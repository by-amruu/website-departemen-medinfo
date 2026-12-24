<script setup lang="ts">
import { onMounted, onUnmounted, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { toastConfirm } from '@/lib/toast'
import { installGlobalMotion, routeEnter, routeLeave } from '@/lib/motion'
import ToastHost from '@/components/ToastHost.vue'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

let disposeMotion: (() => void) | null = null

onMounted(async () => {
  disposeMotion = installGlobalMotion()
  auth.startAuthListener()
  try {
    await auth.loadSession()
  } catch {
    // Sesi nonaktif / gagal dimuat: router guard akan mengarahkan ke login.
  }
})

onUnmounted(() => {
  auth.stopAuthListener()
  disposeMotion?.()
  disposeMotion = null
})

// Bila sesi berakhir (mis. logout di tab lain), arahkan ke halaman login.
watch(
  () => auth.profile,
  (profile) => {
    if (!profile && auth.initialized && !route.meta.public) {
      void router.push('/login')
    }
  },
)

const isLogin = computed(() => route.name === 'login')
const nav = computed(() => {
  const items = [
    { to: '/', label: 'Dashboard' },
    { to: '/proker', label: 'Proker' },
    { to: '/kalender', label: 'Hari Besar' },
    { to: '/ulang-tahun', label: 'Ulang Tahun' },
    { to: '/dokumentasi', label: 'Dokumentasi' },
  ]
  if (auth.admin) {
    items.push({ to: '/anggota', label: 'Anggota BEM' })
  }
  return items
})

function isNavActive(to: string): boolean {
  if (to === '/') return route.path === '/'
  return route.path === to || route.path.startsWith(`${to}/`)
}

function logout() {
  toastConfirm({
    title: 'Keluar dulu ya?',
    message: 'Kamu bakal dikeluarkan dari sini. Kalau mau masuk lagi, masuk pakai akun kamu seperti biasa.',
    confirmLabel: 'Ya, keluar',
    cancelLabel: 'Batal',
    tone: 'primary',
    onConfirm: async () => {
      await auth.signOut()
      await router.push('/login')
    },
  })
}
</script>

<template>
  <RouterView v-if="isLogin" />
  <div v-else class="min-h-screen bg-paper text-ink lg:flex">
    <!-- Rail kiri tetap (desktop) -->
    <aside
      class="hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:w-60 lg:shrink-0 lg:flex-col lg:border-r lg:border-ink lg:bg-paper lg:px-7 lg:py-8"
    >
      <RouterLink to="/" class="block w-fit">
        <span class="flex items-center gap-3">
          <img
            src="/logo-bem.png"
            alt="Logo BEM"
            width="44"
            height="44"
            data-logo
            class="h-11 w-11 shrink-0 object-cover mix-blend-multiply"
          />
          <span class="text-[1.5rem] font-bold leading-none tracking-[-0.045em]">MEDINFO</span>
        </span>
        <span class="mt-3 block h-[3px] w-8 bg-navy"></span>
        <span class="eyebrow mt-2 block">Media &amp; Informasi</span>
      </RouterLink>

      <nav v-if="auth.profile" class="mt-10 flex flex-col" aria-label="Navigasi utama">
        <RouterLink
          v-for="(item, idx) in nav"
          :key="item.to"
          :to="item.to"
          data-nav-link
          class="group -ml-7 flex items-baseline gap-3 border-l-2 py-1.5 pl-7 pr-2 text-sm transition-colors"
          :class="
            isNavActive(item.to)
              ? 'border-navy font-medium text-navy'
              : 'border-transparent text-ink-soft hover:border-rule hover:text-ink'
          "
        >
          <span
            data-nav-index
            class="num text-[10px] tabular-nums transition-colors group-hover:text-navy"
            :class="isNavActive(item.to) ? 'text-navy' : 'text-muted'"
          >
            {{ String(idx + 1).padStart(2, '0') }}
          </span>
          <span>{{ item.label }}</span>
        </RouterLink>
      </nav>

      <div class="flex-1"></div>

      <div v-if="auth.profile" class="border-t border-rule pt-4">
        <RouterLink to="/profil" class="group block">
          <span class="block truncate text-sm font-medium transition-colors group-hover:text-navy">
            {{ auth.profile.name }}
          </span>
        </RouterLink>
        <button type="button" class="btn btn-quiet btn-sm mt-3 w-full" @click="logout">Keluar</button>
      </div>
    </aside>

    <div class="flex min-w-0 flex-1 flex-col">
      <!-- Header + nav horizontal (mobile/tablet) -->
      <header class="sticky top-0 z-20 border-b border-ink bg-paper lg:hidden">
        <div class="flex items-center justify-between gap-3 px-5 pt-4">
          <RouterLink to="/" class="flex items-center gap-2">
            <img
              src="/logo-bem.png"
              alt="Logo BEM"
              width="32"
              height="32"
              data-logo
              class="h-8 w-8 shrink-0 object-cover mix-blend-multiply"
            />
            <span class="text-lg font-bold leading-none tracking-[-0.04em]">MEDINFO</span>
          </RouterLink>
          <div v-if="auth.profile" class="flex items-center gap-3 text-xs">
            <RouterLink to="/profil" class="max-w-36 truncate font-medium hover:text-navy">
              {{ auth.profile.name }}
            </RouterLink>
            <button
              type="button"
              class="text-muted underline decoration-rule underline-offset-4 transition-colors hover:text-ink"
              @click="logout"
            >
              Keluar
            </button>
          </div>
        </div>
        <nav
          v-if="auth.profile"
          class="mt-3 flex gap-5 overflow-x-auto px-5 pb-3 text-sm"
          aria-label="Navigasi utama"
        >
          <RouterLink
            v-for="item in nav"
            :key="item.to"
            :to="item.to"
            class="shrink-0 whitespace-nowrap border-b-2 pb-1.5 transition-colors"
            :class="
              isNavActive(item.to)
                ? 'border-navy font-medium text-navy'
                : 'border-transparent text-ink-soft hover:text-ink'
            "
          >
            {{ item.label }}
          </RouterLink>
        </nav>
      </header>

      <main class="mx-auto w-full max-w-5xl flex-1 px-5 py-8 sm:px-8 lg:px-12 lg:py-12">
        <p v-if="auth.loading" class="eyebrow">Sebentar ya, lagi dimuat...</p>
        <RouterView v-else v-slot="{ Component, route: current }">
          <Transition
            appear
            :css="false"
            mode="out-in"
            @enter="routeEnter"
            @leave="routeLeave"
          >
            <component :is="Component" :key="current.fullPath" />
          </Transition>
        </RouterView>
      </main>
    </div>
  </div>
  <ToastHost />
</template>
