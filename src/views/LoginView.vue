<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { isSupabaseConfigured } from '@/lib/supabase'
import { errorMessage } from '@/lib/ui'
import { toastError, toastSuccess } from '@/lib/toast'
import { formatDateId, wibToday } from '@/lib/domain/dates'

const auth = useAuthStore()
const router = useRouter()
const today = wibToday()
const email = ref('')
const password = ref('')

async function submit() {
  try {
    await auth.signIn(email.value, password.value)
    toastSuccess(`Selamat datang, ${auth.profile?.name ?? 'pengguna'}.`, { center: true })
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
      class="flex flex-col justify-between border-b border-ink px-6 py-8 sm:px-10 lg:col-span-7 lg:border-b-0 lg:border-r lg:px-14 lg:py-12"
    >
      <div class="flex items-center gap-3">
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
        <p class="eyebrow mb-5">Sistem internal</p>
        <h1 class="text-[clamp(2.5rem,6vw,4.75rem)] font-semibold leading-[0.95] tracking-[-0.04em]">
          Departemen<br />Media dan<br />Informasi
        </h1>
      </div>

      <div class="border-t border-ink pt-4">
        <dl class="grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-3">
          <div>
            <dt class="eyebrow">Hari ini</dt>
            <dd class="num mt-1 text-xs">{{ formatDateId(today) }} · WIB</dd>
          </div>
          <div>
            <dt class="eyebrow">Akses</dt>
            <dd class="mt-1 text-xs">Khusus pengurus</dd>
          </div>
          <div>
            <dt class="eyebrow">Akun</dt>
            <dd class="mt-1 text-xs">Dikelola admin</dd>
          </div>
        </dl>
      </div>
    </section>

    <!-- Panel kanan: form masuk -->
    <section class="flex items-center px-6 py-12 sm:px-10 lg:col-span-5 lg:px-14">
      <div class="w-full max-w-sm">
        <p class="eyebrow">Masuk</p>
        <h2 class="mt-2 text-2xl font-semibold leading-tight tracking-tight">
          Selamat datang kembali.
        </h2>
        <p class="lede mt-2 text-sm">
          Gunakan akun yang diberikan admin untuk melanjutkan.
        </p>

        <p v-if="!isSupabaseConfigured" class="notice-error mt-5">
          Supabase belum dikonfigurasi. Isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY di .env lalu
          restart dev server.
        </p>

        <form class="mt-8 space-y-6" @submit.prevent="submit">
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
            {{ auth.loading ? 'Memproses...' : 'Masuk' }}
          </button>
        </form>
      </div>
    </section>
  </main>
</template>
