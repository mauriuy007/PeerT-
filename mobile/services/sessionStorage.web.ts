import { AuthResponse, authApi, usersApi } from './api';
import type { Session } from './sessionStorage';

export type { Session } from './sessionStorage';

/**
 * Browser session. The JWT lives in an httpOnly cookie set by the backend, so
 * page scripts never see it: `token` is empty and requests rely on the cookie.
 */
const SIGNED_OUT_KEY = 'peert.signedOut';

function setSignedOut(value: boolean) {
  try {
    if (value) localStorage.setItem(SIGNED_OUT_KEY, '1');
    else localStorage.removeItem(SIGNED_OUT_KEY);
  } catch {
    // Storage blocked: only the offline sign-out retry is lost.
  }
}

function isSignedOut(): boolean {
  try {
    return localStorage.getItem(SIGNED_OUT_KEY) !== null;
  } catch {
    return false;
  }
}

export async function startSession({ user }: AuthResponse): Promise<Session | null> {
  setSignedOut(false);
  return { token: '', userId: user.id };
}

export async function restoreSession(): Promise<Session | null> {
  // The last sign-out didn't reach the server: finish it before anything else.
  if (isSignedOut()) {
    await endSession();
    return null;
  }
  try {
    const { id } = await usersApi.me();
    return { token: '', userId: id };
  } catch {
    return null;
  }
}

export async function endSession(): Promise<void> {
  setSignedOut(true);
  // Whoever signs in next starts at Home, not on this person's last screen.
  if (!window.location.pathname.startsWith('/join/')) window.history.replaceState(null, '', '/');
  try {
    await authApi.logout();
    setSignedOut(false);
  } catch {
    // Offline: retried on the next load.
  }
}
