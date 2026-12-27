import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase as supabaseAuth } from '../../../lib/supabase'; // main LIBA client — single GoTrueClient for auth
import { supabase } from '../../../lib/supabaseRecruit'; // recruit schema client — DB queries only
import type { RecruitUser } from '../types';

interface AuthState {
  session: Session | null;
  profile: RecruitUser | null;
  loading: boolean;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
}

export const AuthContext = createContext<AuthState>({
  session: null,
  profile: null,
  loading: true,
  refreshProfile: async () => {},
  signOut: async () => {},
});

export function useAuth() {
  return useContext(AuthContext);
}

export function useAuthProvider(): AuthState {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<RecruitUser | null>(null);
  const [loading, setLoading] = useState(true);

  const claim = useCallback(async (fullName = '') => {
    const { data, error } = await supabase.rpc('claim_profile', { p_full_name: fullName });
    if (!error && data) setProfile(data as RecruitUser);
  }, []);

  useEffect(() => {
    // use the main LIBA auth client to avoid competing GoTrueClient instances
    supabaseAuth.auth.getSession().then(async ({ data }) => {
      setSession(data.session);
      if (data.session) {
        try { await claim(); } catch { /* claim_profile RPC error — user not in recruit schema */ }
      }
      setLoading(false);
    }).catch(() => setLoading(false));

    const { data: sub } = supabaseAuth.auth.onAuthStateChange((_event, s) => {
      setSession(s);
      if (s) {
        const pendingName = localStorage.getItem('recruit:signupName') || '';
        localStorage.removeItem('recruit:signupName');
        // Defer the claim RPC OUTSIDE this callback. onAuthStateChange runs inside
        // GoTrue's navigator.locks mutex; awaiting another Supabase call here
        // deadlocks the lock → every later getSession()/query hangs ("טוען..."
        // forever on BACK, empty dropdowns, stuck "פותח..."). setTimeout(0) lets
        // the lock release first. See CLAUDE.md 25.12 (same class of bug).
        setTimeout(() => { void claim(pendingName).catch(() => {}); }, 0);
      } else {
        setProfile(null);
      }
    });
    return () => sub.subscription.unsubscribe();
  }, [claim]);

  return {
    session,
    profile,
    loading,
    refreshProfile: () => claim(),
    signOut: async () => { await supabaseAuth.auth.signOut(); },
  };
}
