<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { updateOwnProfile } from '@/lib/services/profiles'
import { ROLE_LABEL } from '@/lib/labels'
import { errorMessage } from '@/lib/ui'

const auth = useAuthStore()
const name = ref('')
const phone_wa = ref('')
const birth_date = ref('')
const error = ref('')
const message = ref('')

function fill() {
  const p = auth.profile
  if (!p) return
  name.value = p.name
  phone_wa.value = p.phone_wa ?? ''
  birth_date.value = p.birth_date ?? ''
}

async function save() {
  error.value = ''
  message.value = ''
  if (!auth.profile) return
  try {
    await updateOwnProfile(auth.profile.id, {
      name: name.value,
      phone_wa: phone_wa.value || null,
      birth_date: birth_date.value || null,
    })
    await auth.loadSession()
    fill()
    message.value = 'Profil diperbarui.'
  } catch (e) {
    error.value = errorMessage(e)
  }
}

onMounted(fill)
</script>

<template>
  <div class="max-w-md space-y-4">
    <h1 class="text-xl font-semibold">Profil Saya</h1>
    <p v-if="error" class="rounded border border-red-300 bg-red-50 p-2 text-sm text-red-700">{{ error }}</p>
    <p v-if="message" class="rounded border border-green-300 bg-green-50 p-2 text-sm text-green-700">{{ message }}</p>

    <form v-if="auth.profile" class="space-y-3 rounded border bg-white p-4 text-sm" @submit.prevent="save">
      <div>
        <div class="text-xs text-gray-500">Email</div>
        <div>{{ auth.profile.email }}</div>
      </div>
      <div>
        <div class="text-xs text-gray-500">Role</div>
        <div>{{ ROLE_LABEL[auth.profile.role] }}</div>
      </div>
      <label class="block">Nama
        <input v-model="name" required class="mt-1 w-full rounded border px-2 py-1" />
      </label>
      <label class="block">Nomor WhatsApp
        <input v-model="phone_wa" placeholder="081234567890" class="mt-1 w-full rounded border px-2 py-1" />
        <span class="text-xs text-gray-500">Dipakai untuk menerima reminder. Format 08... atau 628...</span>
      </label>
      <label class="block">Tanggal lahir
        <input v-model="birth_date" type="date" class="mt-1 w-full rounded border px-2 py-1" />
      </label>
      <button type="submit" class="rounded bg-gray-900 px-3 py-1 text-white">Simpan profil</button>
    </form>
  </div>
</template>
