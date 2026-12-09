import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Session } from '@supabase/supabase-js';
import { api } from '../lib/api';
import { supabase } from '../lib/supabase';
import type { MeResponse } from '../lib/types';

interface AuthValue {
  session: Session | null;
  me: MeResponse | null;
  loading: boolean;
  signIn: (identifier: string, password: string) => Promise<void>;
  signUp: (name: string, username: string, email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [me, setMe] = useState<MeResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const loadMe = useCallback(async () => {
    try {
      const data = await api<MeResponse>('/api/me');
      setMe(data);
    } catch {
      setMe(null);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      setLoading(false);
      if (data.session) void loadMe();
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      if (next) void loadMe();
      else setMe(null);
    });
    return () => {
      mounted = false;
      listener.subscription.unsubscribe();
    };
  }, [loadMe]);

  const signIn = useCallback(async (identifier: string, password: string) => {
    let email = identifier.trim();
    if (!email.includes('@')) {
      const resolved = await supabase.rpc('resolve_login_email', { p_username: email });
      if (resolved.error) throw new Error('Login username belum aktif');
      if (!resolved.data) throw new Error('Username tidak ditemukan');
      email = String(resolved.data);
    }
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new Error(error.message);
  }, []);

  const signUp = useCallback(
    async (name: string, username: string, email: string, password: string) => {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { name, username } },
      });
      if (error) throw new Error(error.message);
      if (!data.session) throw new Error('Cek email untuk konfirmasi, lalu masuk');
    },
    [],
  );

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setMe(null);
  }, []);

  const value = useMemo<AuthValue>(
    () => ({ session, me, loading, signIn, signUp, signOut, refresh: loadMe }),
    [session, me, loading, signIn, signUp, signOut, loadMe],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
