<script setup lang="ts">
import { onMounted, ref, computed } from 'vue'
import {
  listReminderSettings,
  updateReminderSetting,
  listReminderLogs,
} from '@/lib/services/reminders'
import { listProfiles } from '@/lib/services/profiles'
import { errorMessage } from '@/lib/ui'
import type { Profile, ReminderLog, ReminderSetting } from '@/lib/types'

const EVENT_LABEL: Record<string, string> = {
  PROJECT_DEADLINE: 'Deadline proker',
  TASK_DEADLINE: 'Deadline tugas',
  CONTENT: 'Deadline desain konten',
  BIRTHDAY: 'Ucapan ulang tahun',
}

const loading = ref(true)
const error = ref('')
const message = ref('')

const settings = ref<(ReminderSetting & { send_time_short: string })[]>([])
const logs = ref<ReminderLog[]>([])
const members = ref<Profile[]>([])

const memberName = computed(() => {
  const map = new Map(members.value.map((m) => [m.id, m.name]))
  return (id: string) => map.get(id) ?? id
})

async function load() {
  loading.value = true
  error.value = ''
  try {
    const [s, l, m] = await Promise.all([listReminderSettings(), listReminderLogs(100), listProfiles(true)])
    settings.value = s.map((row) => ({ ...row, send_time_short: row.send_time.slice(0, 5) }))
    logs.value = l
    members.value = m
  } catch (e) {
    error.value = errorMessage(e)
  } finally {
    loading.value = false
  }
}

async function saveSetting(row: ReminderSetting & { send_time_short: string }) {
  error.value = ''
  message.value = ''
  try {
    await updateReminderSetting(row.id, { enabled: row.enabled, send_time: row.send_time_short })
    message.value = 'Pengaturan reminder disimpan.'
    await load()
  } catch (e) {
    error.value = errorMessage(e)
  }
}

onMounted(load)
</script>

<template>
  <div class="space-y-6">
    <h1 class="text-xl font-semibold">Pengaturan Reminder WhatsApp</h1>

    <p class="rounded border border-amber-300 bg-amber-50 p-2 text-sm text-amber-800">
      Integrasi Fonnte & cron pengiriman diaktifkan pada tahap akhir. Halaman ini menyiapkan aturan pengingat;
      log akan terisi setelah pengiriman berjalan.
    </p>
    <p v-if="error" class="rounded border border-red-300 bg-red-50 p-2 text-sm text-red-700">{{ error }}</p>
    <p v-if="message" class="rounded border border-green-300 bg-green-50 p-2 text-sm text-green-700">{{ message }}</p>

    <section class="space-y-3 rounded border bg-white p-4">
      <h2 class="font-semibold">Aturan pengingat</h2>
      <p v-if="loading" class="text-sm text-gray-500">Memuat...</p>
      <div v-else class="overflow-x-auto">
        <table class="w-full text-left text-sm">
          <thead class="border-b bg-gray-50 text-xs uppercase text-gray-500">
            <tr>
              <th class="px-2 py-2">Jenis</th>
              <th class="px-2 py-2">H-</th>
              <th class="px-2 py-2">Aktif</th>
              <th class="px-2 py-2">Jam kirim (WIB)</th>
              <th class="px-2 py-2"></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in settings" :key="row.id" class="border-b last:border-b-0">
              <td class="px-2 py-2">{{ EVENT_LABEL[row.event_type] ?? row.event_type }}</td>
              <td class="px-2 py-2">{{ row.days_before }}</td>
              <td class="px-2 py-2"><input v-model="row.enabled" type="checkbox" /></td>
              <td class="px-2 py-2"><input v-model="row.send_time_short" type="time" class="rounded border px-2 py-1" /></td>
              <td class="px-2 py-2"><button type="button" class="rounded border px-2 py-1 text-xs" @click="saveSetting(row)">Simpan</button></td>
            </tr>
          </tbody>
        </table>
      </div>
      <p class="text-xs text-gray-500">
        Pengiriman mengikuti jadwal cron harian (±08:00 WIB). Jam kirim disiapkan untuk kustomisasi bila cron dijalankan lebih sering.
      </p>
    </section>

    <section class="space-y-3 rounded border bg-white p-4">
      <h2 class="font-semibold">Log pengiriman (100 terakhir)</h2>
      <p v-if="logs.length === 0" class="text-sm text-gray-500">Belum ada log pengiriman.</p>
      <div v-else class="overflow-x-auto">
        <table class="w-full text-left text-xs">
          <thead class="border-b bg-gray-50 uppercase text-gray-500">
            <tr>
              <th class="px-2 py-2">Tanggal</th>
              <th class="px-2 py-2">Jenis</th>
              <th class="px-2 py-2">Penerima</th>
              <th class="px-2 py-2">Status</th>
              <th class="px-2 py-2">Terkirim</th>
              <th class="px-2 py-2">Respons</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="log in logs" :key="log.id" class="border-b last:border-b-0">
              <td class="px-2 py-2">{{ log.scheduled_for }}</td>
              <td class="px-2 py-2">{{ EVENT_LABEL[log.event_type] ?? log.event_type }}</td>
              <td class="px-2 py-2">{{ memberName(log.recipient_id) }}</td>
              <td class="px-2 py-2" :class="log.status === 'TERKIRIM' ? 'text-green-700' : 'text-red-700'">{{ log.status }}</td>
              <td class="px-2 py-2">{{ log.sent_at ? new Date(log.sent_at).toLocaleString('id-ID') : '-' }}</td>
              <td class="max-w-xs truncate px-2 py-2" :title="log.provider_response ?? ''">{{ log.provider_response ?? '-' }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>
