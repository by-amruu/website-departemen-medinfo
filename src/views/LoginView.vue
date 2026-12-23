<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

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
    error.value = e instanceof Error ? e.message : 'Gagal masuk'
  }
}
</script>

<template>
  <main class="mx-auto max-w-sm p-6 space-y-3">
    <h1 class="text-lg font-semibold">Masuk</h1>
    <form class="space-y-3" @submit.prevent="submit">
      <input v-model="email" type="email" required placeholder="Email" class="block w-full rounded border px-2 py-1" />
      <input v-model="password" type="password" required placeholder="Kata sandi" class="block w-full rounded border px-2 py-1" />
      <button type="submit" :disabled="auth.loading" class="rounded border px-3 py-1">Masuk</button>
      <p v-if="error" class="text-red-600">{{ error }}</p>
    </form>
  </main>
</template>
