import { Prisma } from '@prisma/client';
import prisma from '../data/prismaClient';
import { ForbiddenError } from '../errors/auth';
import { CannotRemoveOwnerError } from '../errors/badRequest';
import { InviteAlreadyPendingError, TooManyPendingInvitesError, UserAlreadyInTripError } from '../errors/conflict';
import { InvalidInviteCodeError, InviteNotFoundError, ParticipantNotFoundError, TripNotFoundError, UserNotFoundError } from '../errors/notFound';
import { EmailLanguage, tripInviteEmail } from '../emails/tripInvite';
import { sendEmail } from './emailService';
import { verifiedAccountEmail } from './emailVerificationService';
import { generateInviteCode, normalizeInviteCode } from './inviteCode';
import { onParticipantLeft } from './pollService';
import { publish, removeFromTrip } from '../realtime/hub';

const INVITE_TTL_MS = 14 * 24 * 60 * 60 * 1000;
const MAX_PENDING_PER_TRIP = 50;
const memberSelect = { id: true, name: true, lastName: true } as const;

const normalizeEmail = (email: string) => email.trim().toLowerCase();

async function isOwner(tripId: number, userId: number) {
  return !!(await prisma.tripParticipant.findFirst({ where: { tripId, userId, role: 'OWNER' } }));
}

/**
 * Invites by email belong to whoever *proved* they own that address: anyone can
 * sign up with (or switch their account to) an email that isn't theirs.
 */
async function verifiedEmailOrNull(userId: number): Promise<string | null> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { email: true, emailVerifiedAt: true } });
  if (!user) throw new UserNotFoundError();
  return user.emailVerifiedAt ? normalizeEmail(user.email) : null;
}

/** Retries on the (astronomically unlikely) unique-code collision. */
export async function withUniqueInviteCode<T>(write: (code: string) => Promise<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await write(generateInviteCode());
    } catch (error) {
      const collision = error instanceof Prisma.PrismaClientKnownRequestError
        && error.code === 'P2002'
        && String(error.meta?.target ?? '').includes('inviteCode');
      if (!collision || attempt >= 4) throw error;
    }
  }
}

// --- Trip-scoped (caller is a member, checked by middleware) ----------------

export async function listTripInvites(tripId: number) {
  const trip = await prisma.trip.findUnique({ where: { id: tripId }, select: { inviteCode: true } });
  if (!trip) throw new TripNotFoundError();
  const invites = await prisma.tripInvite.findMany({
    where: { tripId, expiresAt: { gt: new Date() } },
    select: {
      id: true, email: true, createdAt: true, expiresAt: true, emailStatus: true, invitedById: true,
      invitedBy: { select: memberSelect },
    },
    orderBy: { createdAt: 'asc' },
  });
  return { inviteCode: trip.inviteCode, invites };
}

export async function createInvite(tripId: number, inviterId: number, rawEmail: string, lang: EmailLanguage) {
  const email = normalizeEmail(rawEmail);

  const alreadyIn = await prisma.tripParticipant.findFirst({
    where: { tripId, user: { email: { equals: email, mode: 'insensitive' } } },
  });
  if (alreadyIn) throw new UserAlreadyInTripError();

  const now = new Date();
  const existing = await prisma.tripInvite.findUnique({ where: { tripId_email: { tripId, email } } });
  if (existing && existing.expiresAt > now) throw new InviteAlreadyPendingError();
  if (existing) await prisma.tripInvite.delete({ where: { id: existing.id } });

  const pending = await prisma.tripInvite.count({ where: { tripId, expiresAt: { gt: now } } });
  if (pending >= MAX_PENDING_PER_TRIP) throw new TooManyPendingInvitesError();

  const [trip, inviter] = await Promise.all([
    prisma.trip.findUnique({ where: { id: tripId }, select: { name: true, inviteCode: true } }),
    prisma.user.findUnique({ where: { id: inviterId }, select: { name: true, lastName: true } }),
  ]);
  if (!trip || !inviter) throw new TripNotFoundError();

  let invite;
  try {
    invite = await prisma.tripInvite.create({
      data: { tripId, email, invitedById: inviterId, expiresAt: new Date(now.getTime() + INVITE_TTL_MS), emailStatus: 'SKIPPED' },
    });
  } catch (error) {
    // Two members inviting the same address at the same moment.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw new InviteAlreadyPendingError();
    throw error;
  }

  // The invite exists (and shows in the app) even if the email fails.
  const message = tripInviteEmail({
    lang,
    inviterName: `${inviter.name} ${inviter.lastName}`.trim(),
    tripName: trip.name,
    inviteCode: trip.inviteCode,
  });
  const emailStatus = await sendEmail({ to: email, ...message, idempotencyKey: `trip-invite-${invite.id}` });

  return prisma.tripInvite.update({
    where: { id: invite.id },
    data: { emailStatus },
    select: { id: true, email: true, createdAt: true, expiresAt: true, emailStatus: true, invitedById: true },
  });
}

/** Whoever sent the invite, or the owner, can revoke it. */
export async function revokeInvite(tripId: number, inviteId: number, userId: number) {
  const invite = await prisma.tripInvite.findFirst({ where: { id: inviteId, tripId } });
  if (!invite) throw new InviteNotFoundError();
  if (invite.invitedById !== userId && !(await isOwner(tripId, userId))) throw new ForbiddenError();
  await prisma.tripInvite.delete({ where: { id: invite.id } });
}

export async function resetInviteCode(tripId: number) {
  return withUniqueInviteCode((inviteCode) =>
    prisma.trip.update({ where: { id: tripId }, data: { inviteCode }, select: { inviteCode: true } }),
  );
}

/** Owner removes someone else, or a member leaves. The owner can't be removed. */
export async function removeParticipant(tripId: number, targetUserId: number, actorId: number) {
  const target = await prisma.tripParticipant.findFirst({ where: { tripId, userId: targetUserId } });
  if (!target) throw new ParticipantNotFoundError();
  if (target.role === 'OWNER') throw new CannotRemoveOwnerError();
  if (targetUserId !== actorId && !(await isOwner(tripId, actorId))) throw new ForbiddenError();
  // Destinations they proposed stay, still attributed to them (FR-PART-3).
  await prisma.tripParticipant.delete({ where: { id: target.id } });
  await afterParticipantLeft(tripId, targetUserId);
}

/** Realtime + polls bookkeeping; the removal itself already succeeded. */
export async function afterParticipantLeft(tripId: number, userId: number | null) {
  if (userId !== null) removeFromTrip(tripId, userId);
  else publish(tripId, { type: 'trip', event: 'members-changed' });
  try {
    await onParticipantLeft(tripId, userId);
  } catch (error) {
    console.error(`[polls] re-evaluating trip ${tripId} after a participant left failed`, error);
  }
}

// --- Joining -----------------------------------------------------------------

export async function joinByCode(userId: number, rawCode: string) {
  const code = normalizeInviteCode(rawCode);
  const trip = code ? await prisma.trip.findUnique({ where: { inviteCode: code }, select: { id: true, name: true } }) : null;
  if (!trip) throw new InvalidInviteCodeError();

  const member = await prisma.tripParticipant.findFirst({ where: { tripId: trip.id, userId } });
  if (member) return { tripId: trip.id, tripName: trip.name, alreadyMember: true };

  // Their email invite to this trip is now redundant, but only clear it if the
  // address is provably theirs.
  const email = await verifiedEmailOrNull(userId);
  await prisma.$transaction([
    prisma.tripParticipant.create({ data: { tripId: trip.id, userId, role: 'MEMBER' } }),
    ...(email ? [prisma.tripInvite.deleteMany({ where: { tripId: trip.id, email } })] : []),
  ]);
  publish(trip.id, { type: 'trip', event: 'members-changed' });
  return { tripId: trip.id, tripName: trip.name, alreadyMember: false };
}

// --- The caller's own invites ------------------------------------------------

export async function listMyInvites(userId: number) {
  const email = await verifiedAccountEmail(userId);
  return prisma.tripInvite.findMany({
    where: { email, expiresAt: { gt: new Date() } },
    select: {
      id: true, createdAt: true, expiresAt: true,
      trip: { select: { id: true, name: true, startDate: true, endDate: true } },
      invitedBy: { select: memberSelect },
    },
    orderBy: { createdAt: 'desc' },
  });
}

/** Only an invite addressed to the caller's verified account email, and not expired. */
async function findMyInvite(inviteId: number, userId: number) {
  const email = await verifiedAccountEmail(userId);
  const invite = await prisma.tripInvite.findFirst({ where: { id: inviteId, email, expiresAt: { gt: new Date() } } });
  if (!invite) throw new InviteNotFoundError();
  return invite;
}

export async function acceptInvite(inviteId: number, userId: number) {
  const invite = await findMyInvite(inviteId, userId);
  const member = await prisma.tripParticipant.findFirst({ where: { tripId: invite.tripId, userId } });
  await prisma.$transaction([
    ...(member ? [] : [prisma.tripParticipant.create({ data: { tripId: invite.tripId, userId, role: 'MEMBER' as const } })]),
    prisma.tripInvite.delete({ where: { id: invite.id } }),
  ]);
  if (!member) publish(invite.tripId, { type: 'trip', event: 'members-changed' });
  return { tripId: invite.tripId };
}

export async function declineInvite(inviteId: number, userId: number) {
  const invite = await findMyInvite(inviteId, userId);
  await prisma.tripInvite.delete({ where: { id: invite.id } });
}
