<script setup lang="ts">
import { useAuthStore } from '@/stores/auth'
import { ROLE_LABEL } from '@/lib/labels'

const auth = useAuthStore()
</script>

<template>
  <div class="max-w-2xl space-y-8">
    <div data-reveal>
      <p class="eyebrow">Akun</p>
      <h1 class="page-title mt-2">Profilku</h1>
    </div>

    <section v-if="auth.profile" data-reveal class="ledger pt-4">
      <dl class="text-sm">
        <div class="grid grid-cols-[7.5rem_1fr] gap-4 border-b border-rule py-3">
          <dt class="eyebrow pt-0.5">Nama</dt>
          <dd class="font-medium">{{ auth.profile.name }}</dd>
        </div>
        <div class="grid grid-cols-[7.5rem_1fr] gap-4 border-b border-rule py-3">
          <dt class="eyebrow pt-0.5">Email</dt>
          <dd class="break-all">{{ auth.profile.email }}</dd>
        </div>
        <div class="grid grid-cols-[7.5rem_1fr] gap-4 py-3">
          <dt class="eyebrow pt-0.5">Peran</dt>
          <dd>{{ ROLE_LABEL[auth.profile.role] }}</dd>
        </div>
      </dl>

      <p class="mt-5 max-w-md text-xs leading-relaxed text-muted">
        Catatan singkat: data ulang tahun anggota BEM diinput di halaman
        <RouterLink to="/anggota" class="link">Anggota BEM</RouterLink>, bukan di sini.
      </p>
    </section>
  </div>
</template>
