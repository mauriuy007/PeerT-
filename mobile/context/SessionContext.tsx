import React, {
  createContext, useCallback, useContext, useEffect, useMemo, useState,
} from 'react';
import i18n from '../i18n';
import { setUnauthorizedHandler } from '../services/api';
import {
  Session, clearToken, decodeSession, loadToken, saveToken,
} from '../services/sessionStorage';

export type { Session } from '../services/sessionStorage';

export type AuthStatus = 'loading' | 'signedOut' | 'signedIn';

type AuthContextValue = {
  status: AuthStatus;
  session: Session | null;
  signIn: (token: string) => Promise<void>;
  signOut: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Owns the auth session for the whole app: restores the JWT from SecureStore on
 * launch, persists it on sign-in, clears it on sign-out, and signs out whenever
 * an authenticated API call comes back 401.
 */
export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [session, setSession] = useState<Session | null>(null);

  const signOut = useCallback(() => {
    setSession(null);
    setStatus('signedOut');
    clearToken();
  }, []);

  const signIn = useCallback(async (token: string) => {
    const next = decodeSession(token);
    if (!next) throw new Error(i18n.t('errors.invalidSession'));
    try {
      await saveToken(token);
    } catch {
      // Keychain write failed: keep the user signed in for this run; they will
      // just need to log in again after a restart.
    }
    setSession(next);
    setStatus('signedIn');
  }, []);

  // Session bootstrap: restore a stored, unexpired token on launch.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const token = await loadToken();
      const restored = token ? decodeSession(token) : null;
      if (token && !restored) await clearToken();
      if (cancelled) return;
      setSession(restored);
      setStatus(restored ? 'signedIn' : 'signedOut');
    })();
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(signOut);
    return () => setUnauthorizedHandler(null);
  }, [signOut]);

  const value = useMemo(
    () => ({ status, session, signIn, signOut }),
    [status, session, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/** Auth status plus sign-in / sign-out actions. Usable anywhere under `SessionProvider`. */
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within a SessionProvider');
  return ctx;
}

/**
 * The current session (token + userId) for screens inside the authenticated
 * navigator. Throws if there is no signed-in session so misuse fails loudly
 * instead of silently sending unauthenticated requests.
 */
export function useSession(): Session {
  const { session } = useAuth();
  if (!session) throw new Error('useSession must be used while signed in');
  return session;
}
