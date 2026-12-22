import { Request, Response } from 'express';
import { EmailAlreadyInUseError } from '../errors/conflict';
import { UserNotFoundError } from '../errors/notFound';
import { EmailVerificationError, InvalidVerificationCodeError, VerificationCooldownError } from '../errors/emailVerification';
import * as emailVerificationService from '../services/emailVerificationService';
import * as userService from '../services/userService';

function sendVerificationError(res: Response, error: EmailVerificationError) {
  const body: Record<string, unknown> = { error: error.message, code: error.code };
  if (error instanceof VerificationCooldownError) {
    body.retryAfterSeconds = error.retryAfterSeconds;
    res.setHeader('Retry-After', String(error.retryAfterSeconds));
  }
  if (error instanceof InvalidVerificationCodeError) body.attemptsLeft = error.attemptsLeft;
  res.status(error.status).json(body);
}

export async function sendVerificationCode(req: Request, res: Response) {
  try {
    res.json(await emailVerificationService.sendVerificationCode(req.user!.id, req.body.lang));
  } catch (error) {
    if (error instanceof EmailVerificationError) return sendVerificationError(res, error);
    if (error instanceof UserNotFoundError) {
      res.status(404).json({ error: error.message });
      return;
    }
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function confirmVerificationCode(req: Request, res: Response) {
  try {
    res.json(await emailVerificationService.confirmVerificationCode(req.user!.id, req.body.code));
  } catch (error) {
    if (error instanceof EmailVerificationError) return sendVerificationError(res, error);
    if (error instanceof UserNotFoundError) {
      res.status(404).json({ error: error.message });
      return;
    }
    console.error(error);
    res.status(500).json({ error: 'Internal server error' });
  }
}


export async function getUserById(req: Request, res: Response) {
  try {
    const user = await userService.getUserById(Number(req.params.id));
    res.json(user);
  } catch (error) {
    if (error instanceof UserNotFoundError) {
      res.status(404).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  }
}


export async function updateUser(req: Request, res: Response) {
  try {
    const user = await userService.updateUser(Number(req.params.id), req.body);
    res.json(user);
  } catch (error) {
    if (error instanceof EmailAlreadyInUseError) {
      res.status(409).json({ error: error.message });
      return;
    }
    if (error instanceof UserNotFoundError) {
      res.status(404).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  }
}

export async function deleteUser(req: Request, res: Response) {
  try {
    await userService.deleteUser(Number(req.params.id));
    res.status(204).send();
  } catch (error) {
    if (error instanceof UserNotFoundError) {
      res.status(404).json({ error: error.message });
      return;
    }
    res.status(500).json({ error: 'Internal server error' });
  }
}
