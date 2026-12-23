<script setup lang="ts">
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
</script>

<template>
  <main class="mx-auto max-w-3xl p-6 space-y-4">
    <h1 class="text-xl font-semibold">Departemen Media dan Informasi</h1>
    <p v-if="auth.loading">Memuat sesi...</p>
    <template v-else-if="auth.profile">
      <p>Masuk sebagai {{ auth.profile.name }} ({{ auth.profile.role }}).</p>
      <button class="rounded border px-3 py-1" @click="auth.signOut()">Keluar</button>
    </template>
    <template v-else>
      <p>Belum masuk.</p>
      <RouterLink class="underline" to="/login">Masuk</RouterLink>
    </template>
  </main>
</template>
