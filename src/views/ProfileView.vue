<script setup lang="ts">
import { useAuthStore } from '@/stores/auth'
import { ROLE_LABEL } from '@/lib/labels'

const auth = useAuthStore()
</script>

<template>
  <div class="max-w-md space-y-4">
    <h1 class="text-xl font-semibold">Profil Saya</h1>
    <section v-if="auth.profile" class="space-y-3 rounded border bg-white p-4 text-sm">
      <div>
        <div class="text-xs text-gray-500">Nama</div>
        <div class="font-medium">{{ auth.profile.name }}</div>
      </div>
      <div>
        <div class="text-xs text-gray-500">Email</div>
        <div class="break-all">{{ auth.profile.email }}</div>
      </div>
      <div>
        <div class="text-xs text-gray-500">Role</div>
        <div>{{ ROLE_LABEL[auth.profile.role] }}</div>
      </div>
      <p class="text-xs text-gray-500">
        Data anggota BEM untuk ulang tahun diinput di halaman <RouterLink to="/anggota" class="underline">Anggota BEM</RouterLink>.
      </p>
    </section>
  </div>
</template>
