import { NextFunction, Request, Response } from 'express';
import { confirmVerificationSchema, sendVerificationSchema, updateUserSchema } from '../validators/userValidator';


export function validateUpdateUser(req: Request, res: Response, next: NextFunction) {
  const { error } = updateUserSchema.validate(req.body, { abortEarly: false });
  if (error) {
    res.status(400).json({ errors: error.details.map((d) => d.message) });
    return;
  }
  next();
}

export function validateSendVerification(req: Request, res: Response, next: NextFunction) {
  const { error, value } = sendVerificationSchema.validate(req.body ?? {}, { abortEarly: false });
  if (error) {
    res.status(400).json({ errors: error.details.map((d) => d.message) });
    return;
  }
  req.body = value;
  next();
}

export function validateConfirmVerification(req: Request, res: Response, next: NextFunction) {
  const { error, value } = confirmVerificationSchema.validate(req.body, { abortEarly: false });
  if (error) {
    res.status(400).json({ errors: error.details.map((d) => d.message) });
    return;
  }
  req.body = value;
  next();
}

/**
 * Account routes act on the caller's own account only. `/me` resolves to the
 * authenticated user; a numeric `:id` must match it, otherwise 403.
 */
export function resolveSelf(req: Request, res: Response, next: NextFunction) {
  const self = req.user!.id;
  const param = req.params.id;
  if (param !== undefined && param !== 'me' && Number(param) !== self) {
    res.status(403).json({ error: 'You can only access your own account' });
    return;
  }
  req.params.id = String(self);
  next();
}
