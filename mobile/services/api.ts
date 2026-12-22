import { Platform } from 'react-native';
import i18n from '../i18n';

const BASE_URL =
  Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000';

export interface AuthResponse {
  token: string;
  user: { id: number; email: string; name: string; lastName: string };
}

/** The server answered with an error status. Network failures stay plain `Error`s. */
export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

let onUnauthorized: (() => void) | null = null;

/**
 * Registers what to do when an authenticated call gets a 401 (expired or invalid
 * token). SessionProvider sets this to `signOut`, which routes back to Auth.
 */
export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler;
}

async function request<T>(path: string, options: RequestInit, authed = false): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...options.headers },
    });
  } catch {
    throw new Error(i18n.t('errors.network'));
  }
  // Only authed calls treat 401 as "session over": on /api/auth/login a 401
  // just means wrong credentials and must surface as a form error.
  if (authed && res.status === 401) {
    onUnauthorized?.();
    throw new Error(i18n.t('errors.sessionExpired'));
  }
  if (res.status === 204) return undefined as T;
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(body.error ?? body.errors?.[0] ?? i18n.t('errors.unknown'), res.status);
  return body as T;
}

/** Same as `request`, but attaches the Bearer token required by every route behind `authenticate`. */
function authedRequest<T>(path: string, token: string, options: RequestInit = {}): Promise<T> {
  return request<T>(
    path,
    { ...options, headers: { Authorization: `Bearer ${token}`, ...options.headers } },
    true,
  );
}

export const authApi = {
  login: (email: string, password: string) =>
    request<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  register: (name: string, lastName: string, email: string, password: string) =>
    request<AuthResponse>('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ name, lastName, email, password }),
    }),

  socialLogin: (provider: 'apple' | 'google', payload: {
    idToken: string;
    email?: string;
    name?: string;
    lastName?: string;
  }) =>
    request<AuthResponse>('/api/auth/social', {
      method: 'POST',
      body: JSON.stringify({ provider, ...payload }),
    }),
};

// ---------------------------------------------------------------------------
// Trips / Destinations / Itinerary
//
// Shapes below mirror prisma/schema.prisma + the Joi validators in
// src/validators/{tripValidator,destinationValidator,itineraryValidator}.ts
// exactly (read from source, not guessed). Notable backend quirks that shape
// this file:
//  - createTripSchema requires `ownerId` in the body even though tripService
//    ignores it and derives the real owner from the authenticated user. We
//    still send the logged-in user's id to satisfy validation.
//  - Trip has NO `description` column/field anywhere in the schema/validator,
//    so it is intentionally not part of CreateTripInput.
//  - Destination has NO relation to Trip and NO date fields. The only way to
//    persist "this destination belongs to this trip" is via an
//    ItineraryItem (tripId + destinationId + date + name + description).
// ---------------------------------------------------------------------------

export type TripParticipantRole = 'OWNER' | 'MEMBER';

export interface TripParticipant {
  id: number;
  userId: number;
  tripId: number;
  role: TripParticipantRole;
  joinedAt: string;
}

export interface Trip {
  id: number;
  name: string;
  startDate: string;
  endDate: string;
  createdAt: string;
  participants: TripParticipant[];
}

export interface Destination {
  id: number;
  city: string;
  country: string;
  countryCode: string;
  latitude: number;
  longitude: number;
  timezone: string;
  description?: string | null;
  imageUrl?: string | null;
  externalId?: string | null;
}

export interface ItineraryItem {
  id: number;
  tripId: number;
  date: string;
  destinationId: number;
  name: string;
  description: string;
  destination?: Destination;
}

export interface TripDetail extends Trip {
  bookings: unknown[];
  expenses: unknown[];
  itineraryItems: ItineraryItem[];
}

export interface CreateTripInput {
  name: string;
  startDate: string; // ISO date string
  endDate: string; // ISO date string
  ownerId: number;
}

export interface CreateDestinationInput {
  city: string;
  country: string;
  countryCode: string; // 2-letter, uppercase
  latitude: number;
  longitude: number;
  timezone: string;
}

export interface CreateItineraryItemInput {
  tripId: number;
  date: string;
  destinationId: number;
  name: string;
  description: string;
}

export const tripsApi = {
  list: (token: string) => authedRequest<Trip[]>('/api/trips', token),

  create: (token: string, data: CreateTripInput) =>
    authedRequest<Trip>('/api/trips', token, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getById: (token: string, id: number) =>
    authedRequest<TripDetail>(`/api/trips/${id}`, token),
};

export const destinationsApi = {
  create: (token: string, data: CreateDestinationInput) =>
    authedRequest<Destination>('/api/destinations', token, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};

export const itineraryApi = {
  create: (token: string, data: CreateItineraryItemInput) =>
    authedRequest<ItineraryItem>('/api/itinerary', token, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};

// ---------------------------------------------------------------------------
// AI: pilot recommendations + support agent. Both run on the backend; the app
// never talks to the AI provider directly.
// ---------------------------------------------------------------------------

/** Mirrors INTERESTS in src/validators/aiValidator.ts. */
export const TRIP_INTERESTS = [
  'beach', 'nature', 'culture', 'food', 'nightlife', 'adventure', 'relax', 'shopping',
] as const;
export type TripInterest = (typeof TRIP_INTERESTS)[number];

export const TRIP_BUDGETS = ['low', 'mid', 'high'] as const;
export type TripBudget = (typeof TRIP_BUDGETS)[number];

export interface RecommendationsInput {
  interests: TripInterest[];
  budget: TripBudget;
  origin?: string;
  note?: string;
  language: 'en' | 'es';
}

export interface Recommendation extends CreateDestinationInput {
  reason: string;
  bestFor: string;
  tradeoff: string;
}

export interface RecommendationsResult {
  pilotMessage: string;
  recommendations: Recommendation[];
}

export interface SupportReply {
  conversationId: number;
  message: { id: number; text: string };
  /** Set when this message created or updated a support ticket. */
  ticketId: number | null;
}

export const recommendationsApi = {
  create: (token: string, tripId: number, data: RecommendationsInput) =>
    authedRequest<RecommendationsResult>(`/api/trips/${tripId}/recommendations`, token, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};

export const supportApi = {
  send: (token: string, message: string, conversationId?: number) =>
    authedRequest<SupportReply>('/api/support/messages', token, {
      method: 'POST',
      body: JSON.stringify({ message, conversationId }),
    }),
};
