import { useEffect, useState } from 'react'
import type { User } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'

const BYPASS_AUTH = import.meta.env.VITE_BYPASS_AUTH === 'true'

// Auth redirects must use the production URL that is whitelisted in Supabase.
// window.location.origin on preview deployments (calculator-git-develop-* / liba-git-develop-*)
// is NOT in the Supabase allowed-redirect list → Supabase falls back to localhost:5173.
const AUTH_REDIRECT_BASE =
  import.meta.env.VITE_APP_URL ||
  (window.location.origin.includes('localhost') ? window.location.origin : 'https://calculator-ashen-delta-32.vercel.app')

const MOCK_USER = {
  id: '00000000-0000-0000-0000-000000000000',
  email: 'dev@localhost',
  app_metadata: {},
  user_metadata: { full_name: 'Dev User' },
  aud: 'authenticated',
  created_at: '',
} as unknown as User

interface AuthState {
  user: User | null
  loading: boolean
  isAdmin: boolean
  signIn: (email: string, password: string) => Promise<{ error: Error | null }>
  signUp: (email: string, password: string, fullName: string) => Promise<{ error: Error | null }>
  signOut: () => Promise<void>
  resetPassword: (email: string) => Promise<{ error: Error | null }>
  signInWithGoogle: () => Promise<{ error: Error | null }>
}

export function useAuth(): AuthState {
  const [user, setUser] = useState<User | null>(BYPASS_AUTH ? MOCK_USER : null)
  const [loading, setLoading] = useState(!BYPASS_AUTH)
  const [isAdmin, setIsAdmin] = useState(BYPASS_AUTH)

  useEffect(() => {
    if (BYPASS_AUTH) return
    // INITIAL_SESSION fires after detectSessionInUrl finishes processing OAuth tokens.
    // Only then do we resolve loading — this avoids the race condition where
    // getSession() returns null mid-exchange and ProtectedRoute bounces to /login.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user ?? null)
      if (event === 'INITIAL_SESSION' || event === 'SIGNED_IN' || event === 'SIGNED_OUT') {
        setLoading(false)
      }
    })
    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (BYPASS_AUTH) return
    if (!user) { setIsAdmin(false); return }
    supabase
      .rpc('check_is_admin')
      .then(({ data }) => setIsAdmin(data === true))
  }, [user])

  const signIn = async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return { error }
  }

  const signUp = async (email: string, password: string, fullName: string) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    })
    return { error }
  }

  const signOut = async () => {
    await supabase.auth.signOut()
  }

  const resetPassword = async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${AUTH_REDIRECT_BASE}/login`,
    })
    return { error }
  }

  const signInWithGoogle = async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${AUTH_REDIRECT_BASE}/auth/callback` },
    })
    return { error }
  }

  return { user, loading, isAdmin, signIn, signUp, signOut, resetPassword, signInWithGoogle }
}
