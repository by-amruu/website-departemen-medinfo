import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { supabase, isSupabaseConfigured } from '@/lib/supabase'
import type { Profile } from '@/lib/types'
import { isAdmin } from '@/lib/domain/permissions'

export const useAuthStore = defineStore('auth', () => {
  const profile = ref<Profile | null>(null)
  const loading = ref(false)
  const initialized = ref(false)

  const admin = computed(() => isAdmin(profile.value))
  const isAuthenticated = computed(() => profile.value !== null)

  async function fetchProfile(userId: string): Promise<Profile | null> {
    const { data, error } = await supabase
      .from('medinfo_profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle()
    if (error) throw error
    return (data as Profile | null) ?? null
  }

  async function loadSession() {
    if (!isSupabaseConfigured) {
      initialized.value = true
      return
    }
    loading.value = true
    try {
      const { data } = await supabase.auth.getSession()
      const user = data.session?.user
      if (!user) {
        profile.value = null
        return
      }
      const p = await fetchProfile(user.id)
      if (p && !p.is_active) {
        await supabase.auth.signOut()
        profile.value = null
        throw new Error('Akun sampeyan lagi ora aktif. Jaluk tulung maring Presma/Kadep ya.')
      }
      profile.value = p
    } finally {
      loading.value = false
      initialized.value = true
    }
  }

  async function signIn(email: string, password: string) {
    loading.value = true
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      })
      if (error) throw new Error(translateAuthError(error.message))
      const p = await fetchProfile(data.user.id)
      if (!p) {
        await supabase.auth.signOut()
        throw new Error('Profil sampeyan ora ketemu. Jaluk tulung maring Presma/Kadep ya.')
      }
      if (!p.is_active) {
        await supabase.auth.signOut()
        throw new Error('Akun sampeyan lagi ora aktif. Jaluk tulung maring Presma/Kadep ya.')
      }
      profile.value = p
    } finally {
      loading.value = false
    }
  }

  async function signOut() {
    await supabase.auth.signOut()
    profile.value = null
  }

  let authSubscription: { unsubscribe: () => void } | null = null

  /**
   * Sinkronkan state login antar tab: bila sesi berakhir/di-logout di tab lain,
   * profil di memori ikut dikosongkan agar form khusus admin tidak lagi tampil.
   */
  function startAuthListener() {
    if (authSubscription) return
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT' || (event === 'TOKEN_REFRESHED' && !session)) {
        profile.value = null
      }
    })
    authSubscription = data.subscription
  }

  function stopAuthListener() {
    authSubscription?.unsubscribe()
    authSubscription = null
  }

  function translateAuthError(msg: string): string {
    if (/invalid login credentials/i.test(msg)) return 'Email utawa kata sandine salah.'
    if (/email not confirmed/i.test(msg)) return 'Email-e urung dikonfirmasi lho.'
    return msg
  }

  return {
    profile,
    loading,
    initialized,
    admin,
    isAuthenticated,
    loadSession,
    signIn,
    signOut,
    startAuthListener,
    stopAuthListener,
  }
})
