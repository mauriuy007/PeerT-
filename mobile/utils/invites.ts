import { Platform } from 'react-native';

/** "K7QX29MDXY" → "K7QX-29MD-XY". Matches the backend email template. */
export function formatInviteCode(code: string): string {
  return code.match(/.{1,4}/g)?.join('-') ?? code;
}

/** What people type or paste: lowercase, dashes, spaces all accepted. */
export function normalizeInviteCode(input: string): string {
  return input.toUpperCase().replace(/[^0-9A-Z]/g, '');
}

/**
 * A web address opens for everyone, app installed or not. Native builds only
 * know it when EXPO_PUBLIC_WEB_URL is set; until then they share peert://.
 */
const WEB_URL = Platform.OS === 'web' ? window.location.origin : process.env.EXPO_PUBLIC_WEB_URL?.replace(/\/$/, '');
export const JOIN_LINK_PREFIX = WEB_URL ? `${WEB_URL}/join/` : 'peert://join/';

export function joinLink(code: string): string {
  return `${JOIN_LINK_PREFIX}${code}`;
}

/** Extracts the code from `peert://join/<code>`, or null for any other URL. */
export function parseJoinLink(url: string | null | undefined): string | null {
  if (!url) return null;
  const match = /^peert:\/\/join\/([A-Za-z0-9-]{4,40})\/?(?:[?#].*)?$/i.exec(url.trim());
  return match ? normalizeInviteCode(match[1]) : null;
}

/** Up to two initials for an avatar. */
export function initials(name: string, lastName?: string): string {
  return `${name.trim().charAt(0)}${(lastName ?? '').trim().charAt(0)}`.toUpperCase() || '?';
}
