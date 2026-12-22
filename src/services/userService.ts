import { Prisma } from '@prisma/client';
import prisma from '../data/prismaClient';
import { EmailAlreadyInUseError } from '../errors/conflict';
import { UserNotFoundError } from '../errors/notFound';
import { deleteTripRows } from './tripService';
import { afterParticipantLeft } from './inviteService';
import { disconnectUser } from '../realtime/hub';

const userSelect = {
  id: true,
  email: true,
  name: true,
  lastName: true,
  emailVerifiedAt: true,
} satisfies Prisma.UserSelect;

type SelectedUser = Prisma.UserGetPayload<{ select: typeof userSelect }>;

/** The account as the API shows it: `emailVerified` instead of the timestamp. */
export function toAccount({ emailVerifiedAt, ...user }: Pick<SelectedUser, keyof SelectedUser>) {
  return { ...user, emailVerified: emailVerifiedAt !== null };
}

export async function getUserById(id: number) {
  const user = await prisma.user.findUnique({ where: { id }, select: userSelect });
  if (!user) throw new UserNotFoundError();
  return toAccount(user);
}

export async function updateUser(id: number, data: { email?: string; name?: string; lastName?: string }) {
  try {
    return await prisma.$transaction(async (tx) => {
      const current = await tx.user.findUnique({ where: { id }, select: { email: true } });
      if (!current) throw new UserNotFoundError();
      // A new address must be proven again: drop verification and any code
      // sent to the old one. A change in letter case is the same mailbox.
      const emailChanged = data.email !== undefined
        && data.email.trim().toLowerCase() !== current.email.trim().toLowerCase();
      if (emailChanged) await tx.emailVerification.deleteMany({ where: { userId: id } });
      const user = await tx.user.update({
        where: { id },
        data: { ...data, ...(emailChanged ? { emailVerifiedAt: null } : {}) },
        select: userSelect,
      });
      return toAccount(user);
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      throw new UserNotFoundError();
    }
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new EmailAlreadyInUseError();
    }
    throw error;
  }
}

/**
 * Deletes an account without breaking the trips it shared:
 * - trips with other travellers stay; if the owner leaves, the member who joined
 *   first becomes the owner
 * - trips left with nobody are deleted
 * - destinations the user proposed stay, without an author (ON DELETE SET NULL)
 * - invites the user sent are withdrawn
 */
export async function deleteUser(id: number) {
  try {
    const sharedTrips: number[] = [];
    await prisma.$transaction(async (tx) => {
      // Lock the trips, always in the same order, so two travellers deleting
      // their accounts (or someone joining) at the same moment can't leave a
      // trip without an owner.
      const trips = await tx.$queryRaw<{ id: number }[]>`
        SELECT "id" FROM "Trip"
        WHERE "id" IN (SELECT "tripId" FROM "TripParticipant" WHERE "userId" = ${id})
        ORDER BY "id"
        FOR UPDATE`;

      await tx.tripParticipant.deleteMany({ where: { userId: id } });
      await tx.tripInvite.deleteMany({ where: { invitedById: id } });

      for (const trip of trips) {
        const remaining = await tx.tripParticipant.findMany({
          where: { tripId: trip.id },
          orderBy: [{ joinedAt: 'asc' }, { id: 'asc' }],
        });
        if (remaining.length === 0) {
          await deleteTripRows(tx, trip.id);
          continue;
        }
        sharedTrips.push(trip.id);
        if (!remaining.some((p) => p.role === 'OWNER')) {
          await tx.tripParticipant.update({ where: { id: remaining[0].id }, data: { role: 'OWNER' } });
        }
      }

      await tx.user.delete({ where: { id } });
    });
    // Their votes went with the account (ON DELETE CASCADE); polls that were
    // only waiting for them can now resolve.
    disconnectUser(id);
    for (const tripId of sharedTrips) await afterParticipantLeft(tripId, null);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      throw new UserNotFoundError();
    }
    throw error;
  }
}
