'use client'

import { PROFILE_COLUMNS } from '@/lib/profile-columns'
import React, { createContext, useContext, useEffect, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/client'
import type { Profile } from '@/lib/supabase/types'

// ─── Supabase singleton ────────────────────────────────────────────────────────
const supabase = createClient()

interface AuthContextValue {
  user: User | null
  profile: Profile | null
  loading: boolean
  signOut: () => Promise<void>
  refreshProfile: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  profile: null,
  loading: true,
  signOut: async () => {},
  refreshProfile: async () => {},
})

// Le téléphone n'est plus lisible dans la table : on récupère le sien à part.
async function withOwnContacts(
  supabase: ReturnType<typeof createClient>,
  profile: Profile
): Promise<Profile> {
  const { data } = await supabase.rpc('my_contacts')
  const own = (data as { id: string; phone: string | null; whatsapp: string | null }[] | null)
    ?.find((c) => c.id === profile.id)
  return { ...profile, phone: own?.phone ?? null, whatsapp: own?.whatsapp ?? null }
}

async function fetchOrCreateProfile(
  userId: string,
  userMeta: Record<string, unknown>
): Promise<Profile | null> {
  try {
    // 1. Essaie de récupérer le profil existant
    const { data, error } = await supabase
      .from('profiles')
      .select(PROFILE_COLUMNS)
      .eq('id', userId)
      .single()

    if (data) return withOwnContacts(supabase, data as unknown as Profile)

    // 2. Profil absent → on le crée (trigger manqué ou race condition)
    if (error?.code === 'PGRST116') {
      const code = Math.random().toString(36).slice(2, 10).toUpperCase()
      // Ne JAMAIS utiliser l'email comme nom — risque de fuite de données
      const rawName = (userMeta?.full_name as string) ?? (userMeta?.name as string) ?? ''
      const name = rawName.trim() || 'Nouveau membre'
      const { data: created, error: insertError } = await supabase
        .from('profiles')
        .insert({ id: userId, name, parrain_code: code, kory_balance: 10 })
        .select(PROFILE_COLUMNS)
        .single()

      if (created) {
        // Créditer les Korys de bienvenue
        await supabase.from('kory_transactions').insert({
          user_id: userId,
          amount: 10,
          reason: "Bienvenue sur Talents d'Afrique !",
        })
        return created as unknown as Profile
      }

      // 3. Conflit (le trigger a déjà créé le profil entre-temps) → re-fetch
      if (insertError?.code === '23505') {
        const { data: existing } = await supabase
          .from('profiles')
          .select(PROFILE_COLUMNS)
          .eq('id', userId)
          .single()
        return (existing as unknown as Profile) ?? null
      }
    }
    return null
  } catch {
    return null
  }
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false

    // ── IMPORTANT : on résout loading dès qu'on connaît l'état auth,
    //   sans attendre le profil — le profil charge en parallèle.
    supabase.auth
      .getSession()
      .then(({ data: { session } }) => {
        if (cancelled) return
        const u = session?.user ?? null
        setUser(u)
        setLoading(false) // ← débloque tout de suite
        if (u) {
          fetchOrCreateProfile(u.id, u.user_metadata ?? {}).then(p => {
            if (!cancelled) setProfile(p)
          })
        }
      })
      .catch(() => {
        if (!cancelled) setLoading(false)
      })

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (cancelled) return
        const u = session?.user ?? null
        setUser(u)
        setLoading(false) // ← débloque aussi ici
        if (u) {
          fetchOrCreateProfile(u.id, u.user_metadata ?? {}).then(p => {
            if (!cancelled) setProfile(p)
          })
        } else {
          setProfile(null)
        }
      }
    )

    return () => {
      cancelled = true
      subscription.unsubscribe()
    }
  }, [])

  // Realtime subscription to own profile changes (ex. admin credits Korys)
  useEffect(() => {
    if (!user?.id) return
    const channel = supabase
      .channel(`profile-${user.id}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'profiles', filter: `id=eq.${user.id}` },
        (payload) => {
          if (payload.new) setProfile(payload.new as Profile)
        }
      )
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [user?.id])

  // Poll profile every 60s as fallback (in case realtime is disabled)
  useEffect(() => {
    if (!user?.id) return
    const interval = setInterval(() => {
      fetchOrCreateProfile(user.id, user.user_metadata ?? {}).then((p) => {
        if (p) setProfile(p)
      })
    }, 60000)
    return () => clearInterval(interval)
  }, [user?.id])

  async function signOut() {
    await supabase.auth.signOut()
    setUser(null)
    setProfile(null)
  }

  async function refreshProfile() {
    if (!user) return
    const p = await fetchOrCreateProfile(user.id, user.user_metadata ?? {})
    setProfile(p)
  }

  return (
    <AuthContext.Provider value={{ user, profile, loading, signOut, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthContextValue {
  return useContext(AuthContext)
}

export function useUser() {
  const { user } = useAuth()
  return user
}

export function useProfile() {
  const { profile } = useAuth()
  return profile
}
