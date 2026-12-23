import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '../../../lib/supabaseRecruit';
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
    supabase.auth.getSession().then(async ({ data }) => {
      setSession(data.session);
      if (data.session) await claim();
      setLoading(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange(async (_event, s) => {
      setSession(s);
      if (s) {
        const pendingName = localStorage.getItem('recruit:signupName') || '';
        await claim(pendingName);
        localStorage.removeItem('recruit:signupName');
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
    signOut: async () => { await supabase.auth.signOut(); },
  };
}
