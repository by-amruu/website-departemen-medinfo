<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { isSupabaseConfigured } from '@/lib/supabase'
import { errorMessage } from '@/lib/ui'

const auth = useAuthStore()
const router = useRouter()
const email = ref('')
const password = ref('')
const error = ref('')

async function submit() {
  error.value = ''
  try {
    await auth.signIn(email.value, password.value)
    await router.push('/')
  } catch (e) {
    error.value = errorMessage(e)
  }
}
</script>

<template>
  <main class="mx-auto flex min-h-screen max-w-sm flex-col justify-center space-y-4 p-6">
    <h1 class="text-lg font-semibold">Masuk — Medinfo BEM</h1>
    <p v-if="!isSupabaseConfigured" class="rounded border border-amber-300 bg-amber-50 p-2 text-sm">
      Supabase belum dikonfigurasi. Isi VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY di .env lalu restart dev server.
    </p>
    <form class="space-y-3" @submit.prevent="submit">
      <input v-model="email" type="email" required placeholder="Email" class="block w-full rounded border px-2 py-1" />
      <input v-model="password" type="password" required placeholder="Kata sandi" class="block w-full rounded border px-2 py-1" />
      <button type="submit" :disabled="auth.loading" class="rounded bg-gray-900 px-3 py-1 text-white disabled:opacity-50">Masuk</button>
      <p v-if="error" class="text-sm text-red-600">{{ error }}</p>
    </form>
    <p class="text-xs text-gray-500">Akun dibuat oleh Presma/Kadep. Hubungi pengurus jika belum punya akun.</p>
  </main>
</template>
