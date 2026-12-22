import { rateLimit } from 'express-rate-limit';

/**
 * Per-user cap on the endpoints that spend Google Places quota. Autocomplete
 * fires as the user types (debounced on the client), so 60/min leaves plenty
 * of room for real use while stopping a runaway client or a scripted abuser.
 * Mounted after `authenticate`, so the key is always the user id.
 */
export const placesRateLimit = rateLimit({
  windowMs: 60 * 1000,
  limit: 60,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: (req) => `user:${req.user!.id}`,
  message: { error: 'Too many searches, wait a moment' },
});
