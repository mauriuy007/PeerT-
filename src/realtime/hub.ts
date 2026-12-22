import { IncomingMessage, Server } from 'http';
import jwt from 'jsonwebtoken';
import { RawData, WebSocket, WebSocketServer } from 'ws';
import prisma from '../data/prismaClient';
import { isAllowedOrigin, sessionTokenFromCookies } from '../middlewares/webClient';

/**
 * Realtime channel per trip over WebSocket (`/api/ws`).
 *
 * The socket only notifies: every write still goes through REST, and clients
 * re-fetch what changed. That keeps permissions (e.g. poll results hidden until
 * you vote) in one place, the REST services.
 *
 * Protocol (JSON text frames):
 *   client → server  {type:'auth', token} · {type:'subscribe', tripId} · {type:'unsubscribe', tripId}
 *   server → client  {type:'ready', userId} · {type:'subscribed', tripId} · {type:'unsubscribed', tripId, reason}
 *                    {type:'presence', tripId, userIds} · {type:'poll', tripId, event, pollId, actor, kind}
 *                    {type:'trip', tripId, event} · {type:'error', code, tripId?}
 *
 * Auth: the apps send their JWT as the first message (not in the URL, which ends
 * up in logs). Browsers can't set headers on a WebSocket, so the web app's
 * session cookie counts too, but only from an allowed origin (WEB_ORIGINS), which
 * blocks cross-site WebSocket hijacking.
 *
 * State lives in this process. Running more than one backend instance needs a
 * shared pub/sub (e.g. Redis) behind publish().
 */

export const REALTIME_PATH = '/api/ws';
const AUTH_TIMEOUT_MS = 10_000;
const HEARTBEAT_MS = 30_000;
const MAX_SUBSCRIPTIONS = 20;
const RATE_WINDOW_MS = 10_000;
const MAX_MESSAGES_PER_WINDOW = 60;
/** setTimeout overflows past ~24.8 days. */
const MAX_TIMER_MS = 2 ** 31 - 1;

export const CLOSE_UNAUTHORIZED = 4401;
export const CLOSE_TOO_MANY_MESSAGES = 4429;

export interface Actor {
  id: number;
  name: string;
}

export type TripEvent =
  | { type: 'poll'; event: 'created' | 'changed' | 'deleted'; pollId: number; actor: Actor | null; kind?: PollChangeKind }
  | { type: 'trip'; event: 'deleted' | 'members-changed' };

export type PollChangeKind = 'vote' | 'runoff' | 'tied' | 'decided' | 'closed';

interface Client {
  ws: WebSocket;
  userId: number | null;
  trips: Set<number>;
  alive: boolean;
  timers: NodeJS.Timeout[];
  windowStart: number;
  messages: number;
}

const clients = new Set<Client>();
const tripSubscribers = new Map<number, Set<Client>>();

function send(client: Client, message: object) {
  if (client.ws.readyState === WebSocket.OPEN) client.ws.send(JSON.stringify(message));
}

function onlineUserIds(tripId: number): number[] {
  const ids = new Set<number>();
  for (const c of tripSubscribers.get(tripId) ?? []) if (c.userId !== null) ids.add(c.userId);
  return [...ids];
}

function broadcastPresence(tripId: number) {
  const message = { type: 'presence', tripId, userIds: onlineUserIds(tripId) };
  for (const c of tripSubscribers.get(tripId) ?? []) send(c, message);
}

function unsubscribe(client: Client, tripId: number) {
  if (!client.trips.delete(tripId)) return false;
  const subs = tripSubscribers.get(tripId);
  subs?.delete(client);
  if (subs && subs.size === 0) tripSubscribers.delete(tripId);
  return true;
}

/** Tells everyone watching a trip that something changed. No-op without listeners. */
export function publish(tripId: number, event: TripEvent) {
  const message = { ...event, tripId };
  for (const c of tripSubscribers.get(tripId) ?? []) send(c, message);
}

/** A participant left or was removed: stop sending them this trip's events. */
export function removeFromTrip(tripId: number, userId: number) {
  let changed = false;
  for (const c of [...(tripSubscribers.get(tripId) ?? [])]) {
    if (c.userId !== userId) continue;
    unsubscribe(c, tripId);
    send(c, { type: 'unsubscribed', tripId, reason: 'removed' });
    changed = true;
  }
  if (changed) broadcastPresence(tripId);
  publish(tripId, { type: 'trip', event: 'members-changed' });
}

/** The account is gone: close its sockets. */
export function disconnectUser(userId: number) {
  for (const c of clients) if (c.userId === userId) c.ws.close(CLOSE_UNAUTHORIZED, 'Account deleted');
}

/** The trip is gone: tell its listeners and drop them. */
export function closeTrip(tripId: number) {
  for (const c of [...(tripSubscribers.get(tripId) ?? [])]) {
    send(c, { type: 'trip', tripId, event: 'deleted' });
    unsubscribe(c, tripId);
  }
}

function authenticate(client: Client, token: unknown) {
  if (typeof token !== 'string' || token.length > 4096) {
    client.ws.close(CLOSE_UNAUTHORIZED, 'Invalid token');
    return;
  }
  let payload: jwt.JwtPayload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET as string) as jwt.JwtPayload;
  } catch {
    client.ws.close(CLOSE_UNAUTHORIZED, 'Invalid token');
    return;
  }
  if (typeof payload.id !== 'number') {
    client.ws.close(CLOSE_UNAUTHORIZED, 'Invalid token');
    return;
  }
  client.userId = payload.id;
  // The session ends when the token does.
  if (payload.exp) {
    const ms = Math.min(payload.exp * 1000 - Date.now(), MAX_TIMER_MS);
    client.timers.push(setTimeout(() => client.ws.close(CLOSE_UNAUTHORIZED, 'Session expired'), Math.max(ms, 0)));
  }
  send(client, { type: 'ready', userId: client.userId });
}

async function subscribe(client: Client, tripId: unknown) {
  if (!Number.isInteger(tripId) || (tripId as number) <= 0) {
    send(client, { type: 'error', code: 'BAD_REQUEST' });
    return;
  }
  const id = tripId as number;
  if (client.trips.has(id)) {
    send(client, { type: 'subscribed', tripId: id });
    return;
  }
  if (client.trips.size >= MAX_SUBSCRIPTIONS) {
    send(client, { type: 'error', code: 'TOO_MANY_SUBSCRIPTIONS', tripId: id });
    return;
  }
  const member = await prisma.tripParticipant.findFirst({
    where: { tripId: id, userId: client.userId! },
    select: { id: true },
  });
  if (!member) {
    send(client, { type: 'error', code: 'FORBIDDEN', tripId: id });
    return;
  }
  if (client.ws.readyState !== WebSocket.OPEN) return;
  client.trips.add(id);
  if (!tripSubscribers.has(id)) tripSubscribers.set(id, new Set());
  tripSubscribers.get(id)!.add(client);
  send(client, { type: 'subscribed', tripId: id });
  broadcastPresence(id);
}

async function onMessage(client: Client, data: RawData, isBinary: boolean) {
  const now = Date.now();
  if (now - client.windowStart > RATE_WINDOW_MS) {
    client.windowStart = now;
    client.messages = 0;
  }
  if (++client.messages > MAX_MESSAGES_PER_WINDOW) {
    client.ws.close(CLOSE_TOO_MANY_MESSAGES, 'Too many messages');
    return;
  }
  if (isBinary) return;

  let message: any;
  try {
    message = JSON.parse(data.toString());
  } catch {
    send(client, { type: 'error', code: 'BAD_REQUEST' });
    return;
  }

  if (message?.type === 'auth') {
    if (client.userId === null) authenticate(client, message.token);
    return;
  }
  if (client.userId === null) {
    client.ws.close(CLOSE_UNAUTHORIZED, 'Authentication required');
    return;
  }

  switch (message?.type) {
    case 'subscribe':
      await subscribe(client, message.tripId);
      break;
    case 'unsubscribe':
      if (unsubscribe(client, message.tripId)) {
        send(client, { type: 'unsubscribed', tripId: message.tripId, reason: 'client' });
        broadcastPresence(message.tripId);
      }
      break;
    default:
      send(client, { type: 'error', code: 'BAD_REQUEST' });
  }
}

function onConnection(ws: WebSocket, req: IncomingMessage) {
  const client: Client = {
    ws, userId: null, trips: new Set(), alive: true, timers: [], windowStart: Date.now(), messages: 0,
  };
  clients.add(client);

  ws.on('pong', () => { client.alive = true; });
  ws.on('message', (data, isBinary) => {
    onMessage(client, data, isBinary).catch((error) => {
      console.error('[realtime] message failed', error);
      send(client, { type: 'error', code: 'INTERNAL' });
    });
  });
  ws.on('error', () => ws.terminate());
  ws.on('close', () => {
    client.timers.forEach(clearTimeout);
    clients.delete(client);
    for (const tripId of [...client.trips]) {
      unsubscribe(client, tripId);
      broadcastPresence(tripId);
    }
  });

  const cookieToken = isAllowedOrigin(req.headers.origin) ? sessionTokenFromCookies(req.headers.cookie) : undefined;
  if (cookieToken) {
    authenticate(client, cookieToken);
  } else {
    client.timers.push(setTimeout(() => {
      if (client.userId === null) ws.close(CLOSE_UNAUTHORIZED, 'Authentication required');
    }, AUTH_TIMEOUT_MS));
  }
}

export function attachRealtime(server: Server) {
  const wss = new WebSocketServer({ noServer: true, maxPayload: 8 * 1024 });

  server.on('upgrade', (req, socket, head) => {
    const { pathname } = new URL(req.url ?? '/', 'http://localhost');
    if (pathname !== REALTIME_PATH) {
      socket.destroy();
      return;
    }
    wss.handleUpgrade(req, socket, head, (ws) => onConnection(ws, req));
  });

  // Drop connections that stopped answering pings (phone went to sleep, lost network).
  const heartbeat = setInterval(() => {
    for (const client of clients) {
      if (!client.alive) {
        client.ws.terminate();
        continue;
      }
      client.alive = false;
      client.ws.ping();
    }
  }, HEARTBEAT_MS);
  server.on('close', () => clearInterval(heartbeat));

  return wss;
}
