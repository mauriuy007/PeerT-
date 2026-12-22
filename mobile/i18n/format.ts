import { currentLocaleTag } from './index';

/**
 * Locale-aware formatting via `Intl` (design spec §6, FR-I18N-2).
 * Never hard-code a locale such as 'es-ES'.
 */

/**
 * Formats a calendar date coming from the API (trip start/end are stored as
 * UTC midnight, e.g. 2026-08-01T00:00:00.000Z). Formatting in UTC keeps the
 * day stable; formatting in the device time zone would show the previous day
 * anywhere west of UTC (e.g. Montevideo, UTC-3).
 */
export function formatDate(iso: string, options: Intl.DateTimeFormatOptions = {}): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat(currentLocaleTag(), {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
    ...options,
  }).format(d);
}

export function formatNumber(value: number, options: Intl.NumberFormatOptions = {}): string {
  return new Intl.NumberFormat(currentLocaleTag(), options).format(value);
}

export function formatCurrency(value: number, currency: string): string {
  return formatNumber(value, { style: 'currency', currency });
}
