import { NextFunction, Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import { recommendationsSchema, supportMessageSchema } from '../validators/aiValidator';

/** Kill switch: AI_ENABLED=false turns every AI endpoint off without a deploy. */
export function requireAiEnabled(_req: Request, res: Response, next: NextFunction) {
  if (process.env.AI_ENABLED === 'false') {
    res.status(503).json({ error: 'The assistant is temporarily unavailable' });
    return;
  }
  next();
}

// Counters live in memory: they reset on restart and are per process. Move to a
// shared store before running more than one instance.
function dailyLimitPerUser(limit: number) {
  return rateLimit({
    windowMs: 24 * 60 * 60 * 1000,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    keyGenerator: (req) => String(req.user!.id),
    message: { error: 'You have reached the daily limit for the assistant' },
  });
}

export const recommendationsLimit = dailyLimitPerUser(10);
export const supportLimit = dailyLimitPerUser(30);

export function validateRecommendations(req: Request, res: Response, next: NextFunction) {
  const { error, value } = recommendationsSchema.validate(req.body ?? {}, { abortEarly: false });
  if (error) {
    res.status(400).json({ errors: error.details.map((d) => d.message) });
    return;
  }
  req.body = value;
  next();
}

export function validateSupportMessage(req: Request, res: Response, next: NextFunction) {
  const { error, value } = supportMessageSchema.validate(req.body ?? {}, { abortEarly: false });
  if (error) {
    res.status(400).json({ errors: error.details.map((d) => d.message) });
    return;
  }
  req.body = value;
  next();
}
