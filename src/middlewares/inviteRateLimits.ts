import { Request } from 'express';
import { rateLimit } from 'express-rate-limit';

// Both are mounted after `authenticate`, so the key is always the user id.
const byUser = (req: Request) => `user:${req.user!.id}`;

/** Email invites send real email: cap them so the app can't be used to spam. */
export const inviteEmailRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: byUser,
  message: { error: 'Too many invites, try again later' },
});

/** Slows down guessing trip codes. */
export const joinRateLimit = rateLimit({
  windowMs: 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: byUser,
  message: { error: 'Too many attempts, wait a moment' },
});
