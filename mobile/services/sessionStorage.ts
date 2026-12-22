import * as SecureStore from 'expo-secure-store';
import type { AuthResponse } from './api';

// Allowed key characters per SecureStore docs: alphanumerics, `.`, `-`, `_`.
const TOKEN_KEY = 'peert.jwt';

export type Session = {
  /** Empty on web, where an httpOnly cookie carries it. */
  token: string;
  userId: number;
};

// iOS and Android. The browser has its own version: sessionStorage.web.ts.

/** Turns a sign-in response into a stored session; null if the token is unusable. */
export async function startSession({ token }: AuthResponse): Promise<Session | null> {
  const session = decodeSession(token);
  if (!session) return null;
  try {
    await SecureStore.setItemAsync(TOKEN_KEY, token);
  } catch {
    // Keychain write failed: keep the user signed in for this run; they will
    // just need to log in again after a restart.
  }
  return session;
}

/** The stored, unexpired session from a previous launch, if any. */
export async function restoreSession(): Promise<Session | null> {
  const token = await loadToken();
  const session = token ? decodeSession(token) : null;
  if (token && !session) await endSession();
  return session;
}

async function loadToken(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function endSession(): Promise<void> {
  try {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
  } catch {
    // Nothing stored or keychain unavailable: either way there is no session.
  }
}

function decodeBase64Url(segment: string): string {
  const base64 = segment.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  return atob(padded);
}

/**
 * Reads the session out of a JWT issued by the backend (`authService.generateToken`,
 * payload `{ id, email }` + `exp`). This only checks shape and expiry locally; the
 * signature is verified by the server, and a 401 from any authed call signs out.
 * Returns null for a malformed or expired token.
 */
function decodeSession(token: string): Session | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    const payload = JSON.parse(decodeBase64Url(parts[1]));
    if (typeof payload.id !== 'number') return null;
    if (typeof payload.exp === 'number' && payload.exp * 1000 <= Date.now()) return null;
    return { token, userId: payload.id };
  } catch {
    return null;
  }
}
