import { Request } from 'express';
import { rateLimit } from 'express-rate-limit';

// Mounted after `authenticate`, so the key is always the user id.
const byUser = (req: Request) => `user:${req.user!.id}`;

/** Each send is a real email: on top of the 60s cooldown, cap them per hour. */
export const sendCodeRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 6,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: byUser,
  message: { error: 'Too many codes requested, try again later', code: 'TOO_MANY_REQUESTS' },
});

/** Each code already allows only 5 tries; this caps guessing across codes. */
export const confirmCodeRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: byUser,
  message: { error: 'Too many attempts, wait a moment', code: 'TOO_MANY_REQUESTS' },
});
