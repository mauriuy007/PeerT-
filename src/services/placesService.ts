import { ExternalServiceError } from '../errors/externalService';

/**
 * Google Places API (New) + Time Zone API. The key lives only in the backend
 * env (GOOGLE_PLACES_API_KEY); the mobile app never talks to Google directly.
 *
 * PLACES_MOCK=true swaps in a small offline city list so the search → add
 * flow can be developed and demoed without a key or quota.
 */
const PLACES_BASE = 'https://places.googleapis.com/v1';
const TIMEZONE_BASE = 'https://maps.googleapis.com/maps/api/timezone/json';
const TIMEOUT_MS = 8000;

export interface CitySearchResult {
  placeId: string;
  displayName: string;
  formattedAddress: string;
}

export interface PlaceDestinationDetails {
  placeId: string;
  city: string;
  country: string;
  countryCode: string;
  latitude: number;
  longitude: number;
  timezone: string;
  description: string | null;
}

export interface PlacesOptions {
  /** BCP-47 language for names/addresses, e.g. "es" or "en". */
  languageCode?: string;
  /**
   * Autocomplete session token (UUID from the client). Sending the same token
   * on the autocomplete calls and the final details call bills them as one
   * session instead of per keystroke.
   */
  sessionToken?: string;
}

export class PlacesNotConfiguredError extends ExternalServiceError {
  constructor() {
    super('Destination search is not configured', 503);
  }
}

function isMock() {
  return process.env.PLACES_MOCK === 'true';
}

function apiKey(): string {
  const key = process.env.GOOGLE_PLACES_API_KEY;
  if (!key) throw new PlacesNotConfiguredError();
  return key;
}

async function googleFetch(url: string, init: RequestInit = {}): Promise<any> {
  let res: Response;
  try {
    res = await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch {
    throw new ExternalServiceError('Destination search is unavailable, try again', 504);
  }
  if (res.ok) return res.json();

  // Log Google's body server-side only: it can echo request details.
  const body = await res.text().catch(() => '');
  console.error(`[places] ${res.status} ${url.split('?')[0]}: ${body.slice(0, 500)}`);
  if (res.status === 429) {
    throw new ExternalServiceError('Destination search is busy, try again in a minute', 503);
  }
  if (res.status === 401 || res.status === 403) {
    // Bad / restricted key or API not enabled: an ops problem, not the user's.
    throw new ExternalServiceError('Destination search is unavailable', 503);
  }
  if (res.status === 404 || res.status === 400) {
    throw new ExternalServiceError('Place not found', 404);
  }
  throw new ExternalServiceError('Destination search failed', 502);
}

export async function searchCities(query: string, opts: PlacesOptions = {}): Promise<CitySearchResult[]> {
  if (isMock()) return mockSearch(query);

  const data = await googleFetch(`${PLACES_BASE}/places:autocomplete`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': apiKey() },
    body: JSON.stringify({
      input: query,
      includedPrimaryTypes: ['(cities)'],
      ...(opts.languageCode && { languageCode: opts.languageCode }),
      ...(opts.sessionToken && { sessionToken: opts.sessionToken }),
    }),
  });

  return (data.suggestions ?? [])
    .filter((s: any) => s.placePrediction)
    .map((s: any) => ({
      placeId: s.placePrediction.placeId,
      displayName: s.placePrediction.structuredFormat?.mainText?.text ?? s.placePrediction.text.text,
      formattedAddress: s.placePrediction.text.text,
    }));
}

export async function getDestinationDetails(placeId: string, opts: PlacesOptions = {}): Promise<PlaceDestinationDetails> {
  if (isMock()) return mockDetails(placeId);

  const key = apiKey();
  const params = new URLSearchParams();
  if (opts.languageCode) params.set('languageCode', opts.languageCode);
  if (opts.sessionToken) params.set('sessionToken', opts.sessionToken);
  const qs = params.toString();

  const place = await googleFetch(`${PLACES_BASE}/places/${encodeURIComponent(placeId)}${qs ? `?${qs}` : ''}`, {
    headers: {
      'X-Goog-Api-Key': key,
      'X-Goog-FieldMask': 'id,displayName,addressComponents,location,editorialSummary',
    },
  });

  let country = '';
  let countryCode = '';
  for (const comp of place.addressComponents ?? []) {
    if (comp.types?.includes('country')) {
      country = comp.longText;
      countryCode = comp.shortText;
    }
  }
  if (!place.location || !countryCode) throw new ExternalServiceError('Place is not a city', 422);

  const latitude: number = place.location.latitude;
  const longitude: number = place.location.longitude;

  // Photos are not stored: Google photo URIs expire within hours and may not be
  // cached. A photo endpoint that resolves them on demand is a follow-up.
  return {
    placeId: place.id ?? placeId,
    city: place.displayName?.text ?? '',
    country,
    countryCode,
    latitude,
    longitude,
    timezone: await fetchTimezone(latitude, longitude, key),
    description: place.editorialSummary?.text ?? null,
  };
}

async function fetchTimezone(lat: number, lng: number, key: string): Promise<string> {
  const timestamp = Math.floor(Date.now() / 1000);
  const url = `${TIMEZONE_BASE}?location=${lat},${lng}&timestamp=${timestamp}&key=${key}`;
  try {
    const data = await googleFetch(url);
    return data.timeZoneId ?? 'UTC';
  } catch {
    return 'UTC';
  }
}

// ---------------------------------------------------------------------------
// Offline mock (PLACES_MOCK=true)
// ---------------------------------------------------------------------------

const MOCK_CITIES: PlaceDestinationDetails[] = [
  ['mock-rome', 'Roma', 'Italia', 'IT', 41.9028, 12.4964, 'Europe/Rome'],
  ['mock-florence', 'Florencia', 'Italia', 'IT', 43.7696, 11.2558, 'Europe/Rome'],
  ['mock-paris', 'París', 'Francia', 'FR', 48.8566, 2.3522, 'Europe/Paris'],
  ['mock-barcelona', 'Barcelona', 'España', 'ES', 41.3874, 2.1686, 'Europe/Madrid'],
  ['mock-madrid', 'Madrid', 'España', 'ES', 40.4168, -3.7038, 'Europe/Madrid'],
  ['mock-lisbon', 'Lisboa', 'Portugal', 'PT', 38.7223, -9.1393, 'Europe/Lisbon'],
  ['mock-buenos-aires', 'Buenos Aires', 'Argentina', 'AR', -34.6037, -58.3816, 'America/Argentina/Buenos_Aires'],
  ['mock-montevideo', 'Montevideo', 'Uruguay', 'UY', -34.9011, -56.1645, 'America/Montevideo'],
  ['mock-punta-del-este', 'Punta del Este', 'Uruguay', 'UY', -34.9627, -54.9451, 'America/Montevideo'],
  ['mock-rio', 'Río de Janeiro', 'Brasil', 'BR', -22.9068, -43.1729, 'America/Sao_Paulo'],
  ['mock-cusco', 'Cusco', 'Perú', 'PE', -13.5319, -71.9675, 'America/Lima'],
  ['mock-mexico-city', 'Ciudad de México', 'México', 'MX', 19.4326, -99.1332, 'America/Mexico_City'],
  ['mock-new-york', 'Nueva York', 'Estados Unidos', 'US', 40.7128, -74.006, 'America/New_York'],
  ['mock-tokyo', 'Tokio', 'Japón', 'JP', 35.6762, 139.6503, 'Asia/Tokyo'],
].map(([placeId, city, country, countryCode, latitude, longitude, timezone]) => ({
  placeId, city, country, countryCode, latitude, longitude, timezone, description: null,
}) as PlaceDestinationDetails);

const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

function mockSearch(query: string): CitySearchResult[] {
  const q = fold(query);
  return MOCK_CITIES.filter((c) => fold(`${c.city} ${c.country}`).includes(q))
    .slice(0, 5)
    .map((c) => ({ placeId: c.placeId, displayName: c.city, formattedAddress: `${c.city}, ${c.country}` }));
}

function mockDetails(placeId: string): PlaceDestinationDetails {
  const city = MOCK_CITIES.find((c) => c.placeId === placeId);
  if (!city) throw new ExternalServiceError('Place not found', 404);
  return city;
}
