<script setup lang="ts">
import { onMounted, onUnmounted, computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { ROLE_LABEL } from '@/lib/labels'
import { errorMessage } from '@/lib/ui'
import { toastError } from '@/lib/toast'
import ToastHost from '@/components/ToastHost.vue'

const auth = useAuthStore()
const route = useRoute()
const router = useRouter()

onMounted(async () => {
  auth.startAuthListener()
  try {
    await auth.loadSession()
  } catch {
    // Sesi nonaktif / gagal dimuat: router guard akan mengarahkan ke login.
  }
})

onUnmounted(() => auth.stopAuthListener())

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

async function logout() {
  try {
    await auth.signOut()
    await router.push('/login')
  } catch (e) {
    toastError(errorMessage(e))
  }
}
</script>

<template>
  <RouterView v-if="isLogin" />
  <div v-else class="min-h-screen bg-gray-50 text-gray-900">
    <header class="border-b bg-white">
      <div class="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-2">
        <RouterLink to="/" class="font-semibold">Medinfo</RouterLink>
        <nav v-if="auth.profile" class="flex flex-wrap gap-3 text-sm">
          <RouterLink
            v-for="item in nav"
            :key="item.to"
            :to="item.to"
            class="hover:underline"
            :class="isNavActive(item.to) ? 'font-semibold underline' : ''"
          >
            {{ item.label }}
          </RouterLink>
        </nav>
        <div v-if="auth.profile" class="ml-auto flex items-center gap-3 text-sm">
          <RouterLink to="/profil" class="hover:underline">
            {{ auth.profile.name }} ({{ ROLE_LABEL[auth.profile.role] }})
          </RouterLink>
          <button class="rounded border px-2 py-1" @click="logout">Keluar</button>
        </div>
      </div>
    </header>
    <main class="mx-auto max-w-6xl p-4">
      <p v-if="auth.loading" class="text-sm text-gray-500">Memuat...</p>
      <RouterView v-else />
    </main>
  </div>
  <ToastHost />
</template>
