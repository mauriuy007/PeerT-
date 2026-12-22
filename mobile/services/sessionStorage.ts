import * as SecureStore from 'expo-secure-store';

// Allowed key characters per SecureStore docs: alphanumerics, `.`, `-`, `_`.
const TOKEN_KEY = 'peert.jwt';

export type Session = {
  token: string;
  userId: number;
};

export function saveToken(token: string): Promise<void> {
  return SecureStore.setItemAsync(TOKEN_KEY, token);
}

export async function loadToken(): Promise<string | null> {
  try {
    return await SecureStore.getItemAsync(TOKEN_KEY);
  } catch {
    return null;
  }
}

export async function clearToken(): Promise<void> {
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
export function decodeSession(token: string): Session | null {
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
