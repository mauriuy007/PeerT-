import { NextFunction, Request, Response } from 'express';
import { rateLimit } from 'express-rate-limit';
import Joi from 'joi';
import { createPollSchema, pollOptionSchema, voteSchema } from '../validators/pollValidator';

function validate(schema: Joi.ObjectSchema) {
  return (req: Request, res: Response, next: NextFunction) => {
    const { error, value } = schema.validate(req.body, { abortEarly: false });
    if (error) {
      res.status(400).json({ errors: error.details.map((d) => d.message) });
      return;
    }
    req.body = value;
    next();
  };
}

export const validateCreatePoll = validate(createPollSchema);
export const validatePollOption = validate(pollOptionSchema);
export const validateVote = validate(voteSchema);

/** Each vote is broadcast to the whole trip: keep a stuck button from flooding it. */
export const pollWriteRateLimit = rateLimit({
  windowMs: 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  keyGenerator: (req: Request) => `user:${req.user!.id}`,
  message: { error: 'Too many requests, wait a moment' },
});
