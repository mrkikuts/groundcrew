import type { Session, User } from '@biltme/backend';
import { createContext, use, useEffect, useMemo, useState, type ReactNode } from 'react';

import { bilt } from '@/lib/bilt';

interface AuthContextValue {
  isLoading: boolean;
  session: Session | null;
  user: User | null;
  sendCode: (email: string) => Promise<void>;
  verifyCode: (email: string, code: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    void bilt.auth.getSession().then(({ data }) => {
      if (mounted) {
        setSession(data.session);
        setIsLoading(false);
      }
    });

    const { data } = bilt.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setIsLoading(false);
    });

    return () => {
      mounted = false;
      data.subscription.unsubscribe();
    };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      isLoading,
      session,
      user: session?.user ?? null,
      sendCode: async (email) => {
        const { error } = await bilt.auth.signInWithOtp({ email });
        if (error) throw error;
      },
      verifyCode: async (email, code) => {
        const { error } = await bilt.auth.verifyOtp({ email, token: code, type: 'email' });
        if (error) throw error;
      },
      signOut: async () => {
        const { error } = await bilt.auth.signOut();
        if (error) throw error;
      },
    }),
    [isLoading, session],
  );

  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth() {
  const value = use(AuthContext);
  if (!value) throw new Error('useAuth must be used inside AuthProvider');
  return value;
}
