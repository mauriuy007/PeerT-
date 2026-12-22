import { createHmac, randomInt, timingSafeEqual } from 'crypto';
import prisma from '../data/prismaClient';
import { EmailLanguage, emailVerificationEmail } from '../emails/emailVerification';
import {
  EmailAlreadyVerifiedError,
  EmailNotVerifiedError,
  InvalidVerificationCodeError,
  VerificationCodeExpiredError,
  VerificationCooldownError,
} from '../errors/emailVerification';
import { UserNotFoundError } from '../errors/notFound';
import { EmailDeliveryResult, sendEmail } from './emailService';

/**
 * Proves an account owns its email with a 6-digit code sent to it.
 * - Only an HMAC of the code is stored, keyed with the server secret.
 * - A code lives 15 minutes and allows 5 tries; a new one can be asked for
 *   after 60 seconds (plus the per-user rate limit on the route).
 * - A code is bound to the address it was sent to: changing the account email
 *   drops verification and any pending code.
 */
const CODE_TTL_MINUTES = 15;
const MAX_ATTEMPTS = 5;
export const RESEND_COOLDOWN_SECONDS = 60;

function hashCode(userId: number, code: string): string {
  return createHmac('sha256', process.env.JWT_SECRET as string).update(`${userId}:${code}`).digest('hex');
}

function sameHash(a: string, b: string): boolean {
  const x = Buffer.from(a, 'hex');
  const y = Buffer.from(b, 'hex');
  return x.length === y.length && timingSafeEqual(x, y);
}

const sameEmail = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

export async function sendVerificationCode(userId: number, lang: EmailLanguage = 'es') {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true, name: true, emailVerifiedAt: true, emailVerification: { select: { sentAt: true } } },
  });
  if (!user) throw new UserNotFoundError();
  if (user.emailVerifiedAt) throw new EmailAlreadyVerifiedError();

  const now = new Date();
  const lastSent = user.emailVerification?.sentAt;
  if (lastSent) {
    const waitMs = lastSent.getTime() + RESEND_COOLDOWN_SECONDS * 1000 - now.getTime();
    if (waitMs > 0) throw new VerificationCooldownError(Math.ceil(waitMs / 1000));
  }

  const code = randomInt(0, 1_000_000).toString().padStart(6, '0');
  const pending = {
    email: user.email,
    codeHash: hashCode(userId, code),
    expiresAt: new Date(now.getTime() + CODE_TTL_MINUTES * 60 * 1000),
    attempts: 0,
    sentAt: now,
  };
  await prisma.emailVerification.upsert({ where: { userId }, create: { userId, ...pending }, update: pending });

  const message = emailVerificationEmail({ lang, name: user.name, code, ttlMinutes: CODE_TTL_MINUTES });
  const emailStatus: EmailDeliveryResult = await sendEmail({
    to: user.email,
    ...message,
    idempotencyKey: `email-verification-${userId}-${now.getTime()}`,
  });
  // Development aid, opt-in and never in production: with no email provider
  // (or Resend's test mode refusing the recipient) the code would be lost.
  if (emailStatus !== 'SENT' && process.env.EMAIL_LOG_CODES === 'true' && process.env.NODE_ENV !== 'production') {
    console.info(`[email] verification code for user ${userId}: ${code}`);
  }

  return { email: user.email, emailStatus, expiresAt: pending.expiresAt, resendAfterSeconds: RESEND_COOLDOWN_SECONDS };
}

export async function confirmVerificationCode(userId: number, code: string) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { email: true, emailVerifiedAt: true } });
  if (!user) throw new UserNotFoundError();
  if (user.emailVerifiedAt) return { emailVerified: true };

  const pending = await prisma.emailVerification.findUnique({ where: { userId } });
  if (!pending || pending.expiresAt <= new Date() || !sameEmail(pending.email, user.email)) {
    throw new VerificationCodeExpiredError();
  }

  // Spend an attempt before comparing, atomically, so parallel guesses can't
  // get past the limit.
  const spent = await prisma.emailVerification.updateMany({
    where: { userId, attempts: { lt: MAX_ATTEMPTS }, codeHash: pending.codeHash },
    data: { attempts: { increment: 1 } },
  });
  if (spent.count === 0) throw new VerificationCodeExpiredError();

  if (!sameHash(hashCode(userId, code), pending.codeHash)) {
    throw new InvalidVerificationCodeError(Math.max(0, MAX_ATTEMPTS - pending.attempts - 1));
  }

  // Only verify the address the code was sent to, even if the email changed
  // in the meantime.
  await prisma.$transaction(async (tx) => {
    const updated = await tx.user.updateMany({
      where: { id: userId, email: pending.email },
      data: { emailVerifiedAt: new Date() },
    });
    if (updated.count === 0) throw new VerificationCodeExpiredError();
    await tx.emailVerification.delete({ where: { userId } });
  });
  return { emailVerified: true };
}

/** The account email, normalized, if it is verified; otherwise EmailNotVerifiedError. */
export async function verifiedAccountEmail(userId: number): Promise<string> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { email: true, emailVerifiedAt: true } });
  if (!user) throw new UserNotFoundError();
  if (!user.emailVerifiedAt) throw new EmailNotVerifiedError();
  return user.email.trim().toLowerCase();
}
