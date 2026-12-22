import { Request, Response } from 'express';
import { ForbiddenError } from '../errors/auth';
import { CannotRemoveOwnerError } from '../errors/badRequest';
import { InviteAlreadyPendingError, TooManyPendingInvitesError, UserAlreadyInTripError } from '../errors/conflict';
import {
  InvalidInviteCodeError,
  InviteNotFoundError,
  ParticipantNotFoundError,
  TripNotFoundError,
  UserNotFoundError,
} from '../errors/notFound';
import { EmailVerificationError } from '../errors/emailVerification';
import * as inviteService from '../services/inviteService';

const STATUS: [new (...args: any[]) => Error, number][] = [
  [CannotRemoveOwnerError, 400],
  [ForbiddenError, 403],
  [TripNotFoundError, 404],
  [UserNotFoundError, 404],
  [InviteNotFoundError, 404],
  [InvalidInviteCodeError, 404],
  [ParticipantNotFoundError, 404],
  [UserAlreadyInTripError, 409],
  [InviteAlreadyPendingError, 409],
  [TooManyPendingInvitesError, 409],
];

function handle(fn: (req: Request, res: Response) => Promise<void>) {
  return async (req: Request, res: Response) => {
    try {
      await fn(req, res);
    } catch (error) {
      if (error instanceof EmailVerificationError) {
        res.status(error.status).json({ error: error.message, code: error.code });
        return;
      }
      const match = STATUS.find(([type]) => error instanceof type);
      if (match) {
        res.status(match[1]).json({ error: (error as Error).message });
        return;
      }
      console.error(error);
      res.status(500).json({ error: 'Internal server error' });
    }
  };
}

const tripId = (req: Request) => Number(req.params.id);

export const listTripInvites = handle(async (req, res) => {
  res.json(await inviteService.listTripInvites(tripId(req)));
});

export const createInvite = handle(async (req, res) => {
  const invite = await inviteService.createInvite(tripId(req), req.user!.id, req.body.email, req.body.lang);
  res.status(201).json(invite);
});

export const revokeInvite = handle(async (req, res) => {
  await inviteService.revokeInvite(tripId(req), Number(req.params.inviteId), req.user!.id);
  res.status(204).send();
});

export const resetInviteCode = handle(async (req, res) => {
  res.json(await inviteService.resetInviteCode(tripId(req)));
});

export const removeParticipant = handle(async (req, res) => {
  await inviteService.removeParticipant(tripId(req), Number(req.params.userId), req.user!.id);
  res.status(204).send();
});

export const joinByCode = handle(async (req, res) => {
  const result = await inviteService.joinByCode(req.user!.id, req.body.code);
  res.status(result.alreadyMember ? 200 : 201).json(result);
});

export const listMyInvites = handle(async (req, res) => {
  res.json(await inviteService.listMyInvites(req.user!.id));
});

export const acceptInvite = handle(async (req, res) => {
  res.json(await inviteService.acceptInvite(Number(req.params.inviteId), req.user!.id));
});

export const declineInvite = handle(async (req, res) => {
  await inviteService.declineInvite(Number(req.params.inviteId), req.user!.id);
  res.status(204).send();
});
