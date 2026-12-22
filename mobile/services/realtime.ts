import { AppState, Platform } from 'react-native';
import { REALTIME_URL } from './api';

/**
 * One WebSocket for the whole app, shared by every screen that watches a trip
 * (backend: src/realtime/hub.ts). It only carries notices ("Ana voted", "who
 * is online"); screens re-fetch over REST when something changes.
 *
 * - Opens on the first subscription, closes a little after the last one goes.
 * - Reconnects with backoff; listeners get `reconnected` so they can catch up
 *   on anything missed while offline.
 * - Closes while the app is in the background and reopens when it comes back.
 * - Apps authenticate with their token; on the web the session cookie does it.
 */

export type PollEventKind = 'vote' | 'runoff' | 'tied' | 'decided' | 'closed';

export type TripEvent =
  | { type: 'poll'; tripId: number; event: 'created' | 'changed' | 'deleted'; pollId: number; actor: { id: number; name: string } | null; kind?: PollEventKind }
  | { type: 'trip'; tripId: number; event: 'deleted' | 'members-changed' }
  | { type: 'presence'; tripId: number; userIds: number[] }
  /** We were removed from the trip, or it is no longer ours to watch. */
  | { type: 'unsubscribed'; tripId: number; reason: 'removed' | 'client' }
  /** The connection came back: re-fetch, events may have been missed. */
  | { type: 'reconnected'; tripId: number };

type Listener = (event: TripEvent) => void;

const CLOSE_UNAUTHORIZED = 4401;
const LINGER_MS = 10_000;
const MAX_BACKOFF_MS = 30_000;

const listeners = new Map<number, Set<Listener>>();
const lastPresence = new Map<number, number[]>();
let socket: WebSocket | null = null;
let ready = false;
let token = '';
let attempts = 0;
let everConnected = false;
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
/** Trips nobody watches any more, kept for a moment: moving between two screens of a trip shouldn't flicker presence. */
const lingering = new Map<number, ReturnType<typeof setTimeout>>();
let foreground = AppState.currentState !== 'background';

function emit(tripId: number, event: TripEvent) {
  for (const listener of [...(listeners.get(tripId) ?? [])]) listener(event);
}

function sendJson(message: object) {
  if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
}

function clearTimers() {
  if (reconnectTimer) clearTimeout(reconnectTimer);
  reconnectTimer = null;
}

function wanted() {
  return listeners.size > 0 && foreground;
}

function connect() {
  clearTimers();
  if (socket || !wanted()) return;
  const ws = new WebSocket(REALTIME_URL);
  socket = ws;
  ready = false;

  ws.onopen = () => {
    // Web: the httpOnly session cookie went with the handshake; there is no token to send.
    if (Platform.OS !== 'web') ws.send(JSON.stringify({ type: 'auth', token }));
  };

  ws.onmessage = (message) => {
    let data: any;
    try {
      data = JSON.parse(String(message.data));
    } catch {
      return;
    }
    if (data.type === 'ready') {
      ready = true;
      attempts = 0;
      const reconnected = everConnected;
      everConnected = true;
      for (const tripId of listeners.keys()) {
        sendJson({ type: 'subscribe', tripId });
        if (reconnected) emit(tripId, { type: 'reconnected', tripId });
      }
      return;
    }
    if (typeof data.tripId !== 'number') return;
    if (data.type === 'presence') lastPresence.set(data.tripId, data.userIds);
    if (data.type === 'presence' || data.type === 'poll' || data.type === 'trip' || data.type === 'unsubscribed') {
      emit(data.tripId, data as TripEvent);
    }
  };

  ws.onclose = (event) => {
    if (socket !== ws) return;
    socket = null;
    ready = false;
    lastPresence.clear();
    // A rejected token won't get better by retrying; the next REST call's 401 signs out.
    if (event.code === CLOSE_UNAUTHORIZED || !wanted()) return;
    const delay = Math.min(1000 * 2 ** attempts, MAX_BACKOFF_MS);
    attempts += 1;
    reconnectTimer = setTimeout(connect, delay);
  };

  // onclose follows and handles the retry.
  ws.onerror = () => {};
}

function disconnect() {
  clearTimers();
  const ws = socket;
  socket = null;
  ready = false;
  lastPresence.clear();
  ws?.close(1000);
}

AppState.addEventListener('change', (state) => {
  const next = state !== 'background';
  if (next === foreground) return;
  foreground = next;
  if (foreground) {
    attempts = 0;
    connect();
  } else {
    disconnect();
  }
});

/**
 * Watches a trip. Returns the unsubscribe function. `authToken` is empty on
 * the web, where the session cookie authenticates the socket.
 */
export function subscribeToTrip(tripId: number, authToken: string, listener: Listener): () => void {
  if (authToken !== token) {
    // Signed in as someone else since the socket opened: start over.
    token = authToken;
    if (socket) disconnect();
  }
  const linger = lingering.get(tripId);
  if (linger) {
    clearTimeout(linger);
    lingering.delete(tripId);
  }
  const isNew = !listeners.has(tripId);
  if (isNew) listeners.set(tripId, new Set());
  listeners.get(tripId)!.add(listener);

  if (!socket) connect();
  else if (ready && isNew && !linger) sendJson({ type: 'subscribe', tripId });

  const presence = lastPresence.get(tripId);
  if (presence) listener({ type: 'presence', tripId, userIds: presence });

  return () => {
    const set = listeners.get(tripId);
    if (!set) return;
    set.delete(listener);
    if (set.size > 0) return;
    lingering.set(tripId, setTimeout(() => {
      lingering.delete(tripId);
      if (listeners.get(tripId)?.size) return;
      listeners.delete(tripId);
      lastPresence.delete(tripId);
      sendJson({ type: 'unsubscribe', tripId });
      if (listeners.size === 0) disconnect();
    }, LINGER_MS));
  };
}
