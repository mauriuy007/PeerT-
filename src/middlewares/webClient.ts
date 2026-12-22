import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';

/**
 * Browser support. The mobile apps keep the JWT in the device's secure store
 * and send it as a Bearer token. A browser has no such store, so the web app
 * gets the same JWT in an httpOnly cookie that page scripts can't read.
 *
 * CSRF: the cookie only counts on requests carrying `X-PeerT-Client: web`.
 * Another site can't add that header without a CORS preflight, which is
 * refused for any origin outside WEB_ORIGINS.
 */
const CLIENT_HEADER = 'x-peert-client';
const SESSION_COOKIE = 'peert_session';
const isProduction = process.env.NODE_ENV === 'production';

const allowedOrigins = (process.env.WEB_ORIGINS ?? (isProduction ? '' : 'http://localhost:8081'))
  .split(',')
  .map((origin) => origin.trim().replace(/\/$/, ''))
  .filter(Boolean);

const cookieOptions = { httpOnly: true, secure: isProduction, sameSite: 'lax', path: '/api' } as const;

export function isWebClient(req: Request): boolean {
  return req.get(CLIENT_HEADER) === 'web';
}

export function cors(req: Request, res: Response, next: NextFunction) {
  const origin = req.get('origin');
  res.vary('Origin');
  if (origin && allowedOrigins.includes(origin)) {
    res.set({
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Credentials': 'true',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE',
      'Access-Control-Allow-Headers': 'Content-Type, X-PeerT-Client',
      'Access-Control-Max-Age': '600',
    });
  }
  if (req.method === 'OPTIONS') {
    res.sendStatus(204);
    return;
  }
  next();
}

export function isAllowedOrigin(origin: string | undefined): boolean {
  return !!origin && allowedOrigins.includes(origin.replace(/\/$/, ''));
}

/** The session token inside a Cookie header, if any. */
export function sessionTokenFromCookies(cookieHeader: string | undefined): string | undefined {
  const prefix = `${SESSION_COOKIE}=`;
  return cookieHeader
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix))
    ?.slice(prefix.length);
}

/** Session token of a web request, or undefined for any other client. */
export function readSessionCookie(req: Request): string | undefined {
  if (!isWebClient(req)) return undefined;
  return sessionTokenFromCookies(req.headers.cookie);
}

/** Answers a sign-in: cookie for web (token left out of the body), JSON token for the apps. */
export function sendSession<T extends { token: string }>(req: Request, res: Response, status: number, result: T) {
  if (!isWebClient(req)) {
    res.status(status).json(result);
    return;
  }
  const { token, ...body } = result;
  const { exp } = jwt.decode(token) as jwt.JwtPayload;
  res.cookie(SESSION_COOKIE, token, { ...cookieOptions, ...(exp ? { expires: new Date(exp * 1000) } : {}) });
  res.status(status).json(body);
}

export function clearSession(_req: Request, res: Response) {
  res.clearCookie(SESSION_COOKIE, cookieOptions);
  res.sendStatus(204);
}
