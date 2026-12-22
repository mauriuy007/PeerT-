import type { Trip } from '../../services/api';

/**
 * Where a trip stands today, for display only. Trip dates are calendar days
 * stored as UTC midnight, so "today" is the device's calendar day in UTC terms
 * (same rule as `ui/DateField`).
 */
export type TripPhase =
  | { kind: 'upcoming'; days: number }
  | { kind: 'ongoing'; day: number; total: number }
  | { kind: 'past' };

const DAY_MS = 86_400_000;

function dayNumber(iso: string): number {
  return Math.floor(new Date(iso).getTime() / DAY_MS);
}

function today(): number {
  const now = new Date();
  return Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / DAY_MS;
}

export function tripPhase(trip: Pick<Trip, 'startDate' | 'endDate'>): TripPhase {
  const now = today();
  const start = dayNumber(trip.startDate);
  const end = dayNumber(trip.endDate);
  if (now < start) return { kind: 'upcoming', days: start - now };
  if (now <= end) return { kind: 'ongoing', day: now - start + 1, total: end - start + 1 };
  return { kind: 'past' };
}

/** Ongoing first, then the nearest departure; past trips last, newest first. */
export function boardOrder(trips: Trip[]): { ahead: Trip[]; past: Trip[] } {
  const byStart = [...trips].sort((a, b) => dayNumber(a.startDate) - dayNumber(b.startDate));
  return {
    ahead: byStart.filter((trip) => tripPhase(trip).kind !== 'past'),
    past: byStart.filter((trip) => tripPhase(trip).kind === 'past').reverse(),
  };
}
