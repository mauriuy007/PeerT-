import { Platform } from 'react-native';
import i18n from '../i18n';

/** EXPO_PUBLIC_API_URL points a build elsewhere; the default is the local backend. */
const BASE_URL = process.env.EXPO_PUBLIC_API_URL
  ?? (Platform.OS === 'android' ? 'http://10.0.2.2:3000' : 'http://localhost:3000');

/** Same host as the REST API: http(s) → ws(s). */
export const REALTIME_URL = `${BASE_URL.replace(/^http/, 'ws').replace(/\/$/, '')}/api/ws`;

// Browsers carry the session in an httpOnly cookie, which the backend only
// accepts together with this header (see src/middlewares/webClient.ts).
const isWeb = Platform.OS === 'web';
const clientHeaders: Record<string, string> = isWeb ? { 'X-PeerT-Client': 'web' } : {};

export interface Account {
  id: number;
  email: string;
  name: string;
  lastName: string;
  /** Proven with a code sent to the email (or by Apple/Google). Needed for email invites. */
  emailVerified: boolean;
}

export interface AuthResponse {
  /** Left out for web clients: see services/sessionStorage.web.ts. */
  token: string;
  user: Account;
  /** Sign-up only: whether the verification code email went out. */
  verificationEmail?: EmailDeliveryStatus;
}

/** Error from the backend, with its HTTP status so screens can pick translated copy. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    /** Stable machine code when the backend sends one, e.g. EMAIL_NOT_VERIFIED. */
    readonly code?: string,
    /** The whole error body, for extra fields such as attemptsLeft. */
    readonly body: Record<string, unknown> = {},
  ) {
    super(message);
    this.name = 'ApiError';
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
      ...(isWeb ? { credentials: 'include' as const } : {}),
      headers: { 'Content-Type': 'application/json', ...clientHeaders, ...options.headers },
    });
  } catch (e: any) {
    // A superseded search is cancelled on purpose: let callers recognise it.
    if (e?.name === 'AbortError') throw e;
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
  if (!res.ok) {
    throw new ApiError(body.error ?? body.errors?.[0] ?? i18n.t('errors.unknown'), res.status, body.code, body);
  }
  return body as T;
}

/** Same as `request`, but attaches the Bearer token required by every route behind `authenticate`. */
function authedRequest<T>(path: string, token: string, options: RequestInit = {}): Promise<T> {
  return request<T>(
    path,
    { ...options, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...options.headers } },
    true,
  );
}

export const authApi = {
  login: (email: string, password: string) =>
    request<AuthResponse>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    }),

  /** `lang` picks the language of the verification email sent on sign-up. */
  register: (name: string, lastName: string, email: string, password: string, lang: EmailLanguage) =>
    request<AuthResponse>('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ name, lastName, email, password, lang }),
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

  /** Web only: drops the session cookie. */
  logout: () => request<void>('/api/auth/logout', { method: 'POST' }),
};

export const usersApi = {
  /** Web only: whose session the cookie holds. A 401 here just means "nobody's". */
  me: () => request<{ id: number }>('/api/users/me', {}),
};

// ---------------------------------------------------------------------------
// Trips / Destinations / Itinerary
//
// Shapes below mirror prisma/schema.prisma + the Joi validators in
// src/validators/{tripValidator,destinationValidator,itineraryValidator}.ts
// exactly (read from source, not guessed).
//  - The trip owner is always the authenticated user (no `ownerId` sent).
//  - A destination joins a trip through TripDestination (who proposed it and
//    when): POST/DELETE /api/trips/:id/destinations.
//  - Destinations come from Google Places via the backend (/destinations/search
//    → /destinations/from-place); the key never reaches the app.
// ---------------------------------------------------------------------------

export type TripParticipantRole = 'OWNER' | 'MEMBER';

/** What other members of a trip can see about a user (no email). */
export interface TripMember {
  id: number;
  name: string;
  lastName: string;
}

export interface TripParticipant {
  id: number;
  userId: number;
  tripId: number;
  role: TripParticipantRole;
  joinedAt: string;
  user?: TripMember;
}

export interface Trip {
  id: number;
  name: string;
  /** Join code (members only). Display with formatInviteCode. */
  inviteCode: string;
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

export interface TripDestination {
  id: number;
  tripId: number;
  destinationId: number;
  /** Null once whoever proposed it deleted their account. */
  addedById: number | null;
  addedAt: string;
  destination: Destination;
  addedBy: TripMember | null;
}

export interface TripDetail extends Trip {
  participants: (TripParticipant & { user: TripMember })[];
  destinations: TripDestination[];
  bookings: unknown[];
  expenses: unknown[];
  itineraryItems: ItineraryItem[];
}

export interface PlaceSuggestion {
  placeId: string;
  displayName: string;
  formattedAddress: string;
}

/** Locale + Places session token, sent on every search call and on the final pick. */
export interface PlacesOptions {
  lang?: string;
  sessionToken?: string;
}

export type EmailDeliveryStatus = 'SENT' | 'FAILED' | 'SKIPPED';
export type EmailLanguage = 'es' | 'en';

/** A pending email invite, as members of the trip see it. */
export interface TripInvite {
  id: number;
  email: string;
  createdAt: string;
  expiresAt: string;
  emailStatus: EmailDeliveryStatus;
  invitedById: number;
  invitedBy?: TripMember;
}

/** An invite addressed to me. */
export interface MyInvite {
  id: number;
  createdAt: string;
  expiresAt: string;
  trip: { id: number; name: string; startDate: string; endDate: string };
  invitedBy: TripMember;
}

export interface JoinResult {
  tripId: number;
  tripName: string;
  alreadyMember: boolean;
}

export interface CreateTripInput {
  name: string;
  startDate: string; // ISO date string
  endDate: string; // ISO date string
}

export interface CreateDestinationInput {
  city: string;
  country: string;
  countryCode: string; // 2-letter, uppercase
  latitude: number;
  longitude: number;
  timezone: string;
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

  addDestination: (token: string, tripId: number, destinationId: number) =>
    authedRequest<TripDestination>(`/api/trips/${tripId}/destinations`, token, {
      method: 'POST',
      body: JSON.stringify({ destinationId }),
    }),

  removeDestination: (token: string, tripId: number, destinationId: number) =>
    authedRequest<void>(`/api/trips/${tripId}/destinations/${destinationId}`, token, { method: 'DELETE' }),

  /** Owner removes someone; with your own id it means "leave the trip". */
  removeParticipant: (token: string, tripId: number, userId: number) =>
    authedRequest<void>(`/api/trips/${tripId}/participants/${userId}`, token, { method: 'DELETE' }),
};

export const invitesApi = {
  listForTrip: (token: string, tripId: number) =>
    authedRequest<{ inviteCode: string; invites: TripInvite[] }>(`/api/trips/${tripId}/invites`, token),

  create: (token: string, tripId: number, email: string, lang: EmailLanguage) =>
    authedRequest<TripInvite>(`/api/trips/${tripId}/invites`, token, {
      method: 'POST',
      body: JSON.stringify({ email, lang }),
    }),

  revoke: (token: string, tripId: number, inviteId: number) =>
    authedRequest<void>(`/api/trips/${tripId}/invites/${inviteId}`, token, { method: 'DELETE' }),

  resetCode: (token: string, tripId: number) =>
    authedRequest<{ inviteCode: string }>(`/api/trips/${tripId}/invite-code/reset`, token, { method: 'POST' }),

  join: (token: string, code: string) =>
    authedRequest<JoinResult>('/api/trips/join', token, { method: 'POST', body: JSON.stringify({ code }) }),

  mine: (token: string) => authedRequest<MyInvite[]>('/api/invites', token),

  accept: (token: string, inviteId: number) =>
    authedRequest<{ tripId: number }>(`/api/invites/${inviteId}/accept`, token, { method: 'POST' }),

  decline: (token: string, inviteId: number) =>
    authedRequest<void>(`/api/invites/${inviteId}/decline`, token, { method: 'POST' }),
};

export const destinationsApi = {
  create: (token: string, data: CreateDestinationInput) =>
    authedRequest<Destination>('/api/destinations', token, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  search: (token: string, query: string, opts: PlacesOptions, signal?: AbortSignal) => {
    const params = new URLSearchParams({ query });
    if (opts.lang) params.set('lang', opts.lang);
    if (opts.sessionToken) params.set('sessionToken', opts.sessionToken);
    return authedRequest<PlaceSuggestion[]>(`/api/destinations/search?${params}`, token, { signal });
  },

  fromPlace: (token: string, placeId: string, opts: PlacesOptions) =>
    authedRequest<Destination>('/api/destinations/from-place', token, {
      method: 'POST',
      body: JSON.stringify({ placeId, ...opts }),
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

// ---------------------------------------------------------------------------
// The caller's own account
// ---------------------------------------------------------------------------

export interface VerificationSent {
  email: string;
  emailStatus: EmailDeliveryStatus;
  expiresAt: string;
  resendAfterSeconds: number;
}

export const accountApi = {
  me: (token: string) => authedRequest<Account>('/api/users/me', token),

  /** Emails a new 6-digit code. 429 VERIFICATION_COOLDOWN carries retryAfterSeconds. */
  sendVerificationCode: (token: string, lang: EmailLanguage) =>
    authedRequest<VerificationSent>('/api/users/me/email-verification', token, {
      method: 'POST',
      body: JSON.stringify({ lang }),
    }),

  /** 400 INVALID_VERIFICATION_CODE carries attemptsLeft; 400 VERIFICATION_CODE_EXPIRED needs a new code. */
  confirmVerificationCode: (token: string, code: string) =>
    authedRequest<{ emailVerified: true }>('/api/users/me/email-verification/confirm', token, {
      method: 'POST',
      body: JSON.stringify({ code }),
    }),
};

// ---------------------------------------------------------------------------
// Polls: the group votes between the trip's destinations
// ---------------------------------------------------------------------------

/** OPEN = round 1 · RUNOFF = round 2, tied options only · TIED = the organiser picks · CLOSED = decided. */
export type PollStatus = 'OPEN' | 'RUNOFF' | 'TIED' | 'CLOSED';
export type PollDecision = 'GROUP' | 'ORGANIZER';

export interface PollDestination {
  id: number;
  city: string;
  country: string;
  countryCode: string;
}

export interface PollOption {
  id: number;
  destination: PollDestination;
  proposedBy: TripMember | null;
  /** Still in the race: in the current round, or one of the organiser's choices when TIED. */
  active: boolean;
  /** Took part in the round whose results are shown. */
  inRound: boolean;
  /** Only when `resultsVisible`. */
  votes?: number;
  voters?: TripMember[];
}

export interface Poll {
  id: number;
  tripId: number;
  title: string;
  status: PollStatus;
  round: number;
  createdAt: string;
  closedAt: string | null;
  decidedBy: PollDecision | null;
  createdBy: TripMember | null;
  winningOptionId: number | null;
  myVoteOptionId: number | null;
  /** Results unlock once you vote in this round, or when voting is over. */
  resultsVisible: boolean;
  /** Whoever started it, or the trip organiser: may close or cancel it. */
  canManage: boolean;
  isOrganizer: boolean;
  progress: { voted: number; total: number; voterIds: number[] };
  options: PollOption[];
}

export interface PollSummary {
  id: number;
  title: string;
  status: PollStatus;
  round: number;
  createdAt: string;
  closedAt: string | null;
  decidedBy: PollDecision | null;
  optionCount: number;
  winner: PollDestination | null;
  progress: { voted: number; total: number };
  iVoted: boolean;
}

export const pollsApi = {
  list: (token: string, tripId: number) =>
    authedRequest<PollSummary[]>(`/api/trips/${tripId}/polls`, token),

  /** 409 POLL_ALREADY_OPEN (with `pollId` in the body) if the trip already has one going. */
  create: (token: string, tripId: number, title: string, destinationIds: number[]) =>
    authedRequest<Poll>(`/api/trips/${tripId}/polls`, token, {
      method: 'POST',
      body: JSON.stringify({ title, destinationIds }),
    }),

  get: (token: string, pollId: number) => authedRequest<Poll>(`/api/polls/${pollId}`, token),

  /** `round` is the round on screen; a new one gives 409 POLL_ROUND_CHANGED. */
  vote: (token: string, pollId: number, optionId: number, round: number) =>
    authedRequest<Poll>(`/api/polls/${pollId}/vote`, token, {
      method: 'POST',
      body: JSON.stringify({ optionId, round }),
    }),

  close: (token: string, pollId: number) =>
    authedRequest<Poll>(`/api/polls/${pollId}/close`, token, { method: 'POST' }),

  decide: (token: string, pollId: number, optionId: number) =>
    authedRequest<Poll>(`/api/polls/${pollId}/decide`, token, {
      method: 'POST',
      body: JSON.stringify({ optionId }),
    }),

  remove: (token: string, pollId: number) =>
    authedRequest<void>(`/api/polls/${pollId}`, token, { method: 'DELETE' }),
};
