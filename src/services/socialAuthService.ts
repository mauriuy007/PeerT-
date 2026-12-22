import { OAuth2Client } from 'google-auth-library';
import { createPublicKey, randomBytes, type JsonWebKey } from 'crypto';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import prisma from '../data/prismaClient';
import { authUser, generateToken } from './authService';

/**
 * Social sign-in only trusts identity data that the provider has signed:
 *  - Apple: the identity token is verified against Apple's public keys
 *    (RS256), issuer https://appleid.apple.com and our client IDs as audience.
 *  - Google: verified by google-auth-library with our client IDs as audience,
 *    so tokens minted for other apps are rejected.
 * The email used to find/link an account is always the provider's *verified*
 * email, never one sent by the client. With no client IDs configured the
 * provider is disabled (fail closed).
 */

function csvEnv(name: string): string[] {
  return (process.env[name] ?? '').split(',').map((v) => v.trim()).filter(Boolean);
}

// Apple: bundle ID (iOS) and/or Services ID (web). Google: iOS/Android/web OAuth client IDs.
const APPLE_CLIENT_IDS = csvEnv('APPLE_CLIENT_IDS');
const GOOGLE_CLIENT_IDS = csvEnv('GOOGLE_CLIENT_IDS');

const APPLE_ISSUER = 'https://appleid.apple.com';
const APPLE_KEYS_URL = 'https://appleid.apple.com/auth/keys';
const APPLE_KEYS_TTL_MS = 60 * 60 * 1000;

const googleClient = new OAuth2Client();

interface SocialPayload {
  providerId: string;
  email: string;
  name: string;
  lastName: string;
}

type AppleJwk = JsonWebKey & { kid: string };
let appleKeys: { keys: AppleJwk[]; fetchedAt: number } | null = null;

async function getAppleKey(kid: string): Promise<AppleJwk> {
  const fresh = appleKeys && Date.now() - appleKeys.fetchedAt < APPLE_KEYS_TTL_MS;
  let key = fresh ? appleKeys!.keys.find((k) => k.kid === kid) : undefined;
  if (!key) {
    // Unknown kid or stale cache: Apple rotates keys, so refetch once.
    const res = await fetch(APPLE_KEYS_URL);
    if (!res.ok) throw new Error('No se pudieron obtener las claves de Apple');
    const body = (await res.json()) as { keys: AppleJwk[] };
    appleKeys = { keys: body.keys, fetchedAt: Date.now() };
    key = body.keys.find((k) => k.kid === kid);
  }
  if (!key) throw new Error('Token de Apple inválido');
  return key;
}

function isTrue(value: unknown): boolean {
  return value === true || value === 'true'; // Apple sends "true" as a string
}

async function decodeAppleToken(idToken: string): Promise<SocialPayload> {
  if (APPLE_CLIENT_IDS.length === 0) throw new Error('Inicio de sesión con Apple no configurado');
  const decoded = jwt.decode(idToken, { complete: true });
  const kid = decoded && typeof decoded === 'object' ? decoded.header.kid : undefined;
  if (!kid) throw new Error('Token de Apple inválido');

  const publicKey = createPublicKey({ key: await getAppleKey(kid), format: 'jwk' });
  const payload = jwt.verify(idToken, publicKey, {
    algorithms: ['RS256'],
    issuer: APPLE_ISSUER,
    audience: APPLE_CLIENT_IDS as [string, ...string[]],
  }) as jwt.JwtPayload;

  if (!payload.sub) throw new Error('Token de Apple inválido');
  return {
    providerId: payload.sub,
    email: isTrue(payload.email_verified) ? String(payload.email ?? '') : '',
    name: '',
    lastName: '',
  };
}

async function decodeGoogleToken(idToken: string): Promise<SocialPayload> {
  if (GOOGLE_CLIENT_IDS.length === 0) throw new Error('Inicio de sesión con Google no configurado');
  const ticket = await googleClient.verifyIdToken({ idToken, audience: GOOGLE_CLIENT_IDS });
  const p = ticket.getPayload();
  if (!p?.sub) throw new Error('Token de Google inválido');
  return {
    providerId: p.sub,
    email: p.email_verified ? p.email ?? '' : '',
    name: p.given_name ?? '',
    lastName: p.family_name ?? '',
  };
}

export async function socialLogin(
  provider: 'apple' | 'google',
  idToken: string,
  // Apple only reveals the user's name to the app on the first sign-in, so the
  // client may pass it. Email is deliberately not overridable.
  overrides: { name?: string; lastName?: string },
) {
  const decoded = provider === 'apple'
    ? await decodeAppleToken(idToken)
    : await decodeGoogleToken(idToken);

  const email = decoded.email;
  const name  = overrides.name  || decoded.name  || 'Usuario';
  const lastName = overrides.lastName || decoded.lastName || '-';

  if (!email) throw new Error('El proveedor no devolvió un email verificado');

  const idField = provider === 'apple' ? 'appleId' : 'googleId';

  const randomPassword = () => bcrypt.hash(randomBytes(32).toString('hex'), 10);
  const now = new Date();

  // 1. Find by provider ID (most reliable, survives email changes)
  let user = await (prisma.user.findUnique as any)({
    where: { [idField]: decoded.providerId },
  });
  // The provider just vouched for this address: if it's still the account's
  // email, that verifies it.
  if (user && !user.emailVerifiedAt && user.email.toLowerCase() === email.toLowerCase()) {
    user = await prisma.user.update({ where: { id: user.id }, data: { emailVerifiedAt: now } });
  }

  // 2. Fall back to email lookup (first-time link)
  if (!user) {
    user = await prisma.user.findUnique({ where: { email } });
    if (user && user.emailVerifiedAt) {
      user = await (prisma.user.update as any)({
        where: { id: user.id },
        data: { [idField]: decoded.providerId },
      });
    } else if (user) {
      // An account that never proved it owns this email may have been opened by
      // someone else with the real owner's address ("pre-hijacking"). The
      // provider proves who owns it, so they take the account over: verified,
      // and the unproven password stops working.
      user = await prisma.$transaction(async (tx) => {
        await tx.emailVerification.deleteMany({ where: { userId: user.id } });
        return (tx.user.update as any)({
          where: { id: user.id },
          data: { [idField]: decoded.providerId, emailVerifiedAt: now, password: await randomPassword() },
        });
      });
    }
  }

  // 3. Create new user
  if (!user) {
    user = await (prisma.user.create as any)({
      data: {
        email,
        name,
        lastName,
        password: await randomPassword(),
        emailVerifiedAt: now,
        [idField]: decoded.providerId,
      },
    });
  }

  const token = generateToken({ id: user.id, email: user.email });
  return { token, user: authUser(user) };
}
