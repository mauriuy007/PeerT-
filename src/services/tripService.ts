import { Prisma, TripParticipantRole } from '@prisma/client';
import prisma from '../data/prismaClient';
import { DestinationAlreadyInTripError, UserAlreadyInTripError } from '../errors/conflict';
import { ForbiddenError } from '../errors/auth';
import { withUniqueInviteCode } from './inviteService';
import { closeTrip } from '../realtime/hub';
import { DestinationNotFoundError, TripDestinationNotFoundError, TripNotFoundError } from '../errors/notFound';

export async function assertTripMembership(tripId: number, userId: number) {
  const participant = await prisma.tripParticipant.findFirst({ where: { tripId, userId } });
  if (!participant) throw new ForbiddenError();
}

/** Public fields of a user shown to the other members of a trip (no email). */
const memberSelect = { id: true, name: true, lastName: true } as const;

const tripDestinationInclude = {
  destination: true,
  addedBy: { select: memberSelect },
} as const;

type CreateTripData = Pick<Prisma.TripCreateInput, 'name' | 'startDate' | 'endDate'>;

export async function createTrip(data: CreateTripData, ownerId: number) {
  const { name, startDate, endDate } = data;
  return withUniqueInviteCode((inviteCode) => prisma.trip.create({
    data: {
      inviteCode,
      name,
      startDate: new Date(startDate as unknown as string),
      endDate: new Date(endDate as unknown as string),
      participants: {
        create: { userId: ownerId, role: 'OWNER' },
      },
    },
    include: { participants: true },
  }));
}

export async function getTripById(id: number) {
  const trip = await prisma.trip.findUnique({
    where: { id },
    include: {
      participants: { include: { user: { select: memberSelect } } },
      destinations: { include: tripDestinationInclude, orderBy: { addedAt: 'asc' } },
      bookings: true,
      expenses: true,
      itineraryItems: { include: { destination: true } },
    },
  });
  if (!trip) throw new TripNotFoundError();
  return trip;
}

export async function getAllTrips(userId: number) {
  return prisma.trip.findMany({
    where: { participants: { some: { userId } } },
    include: { participants: true },
  });
}

export async function updateTrip(id: number, data: Prisma.TripUpdateInput) {
  try {
    return await prisma.trip.update({ where: { id }, data });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      throw new TripNotFoundError();
    }
    throw error;
  }
}

/**
 * Deletes a trip and everything in it. Child rows reference Trip with ON DELETE
 * RESTRICT, so a bare delete always fails (every trip has at least its owner as
 * participant). Expenses go first because they may point at itinerary items.
 */
export async function deleteTripRows(tx: Prisma.TransactionClient, id: number) {
  await tx.expense.deleteMany({ where: { tripId: id } });
  await tx.booking.deleteMany({ where: { tripId: id } });
  await tx.itineraryItem.deleteMany({ where: { tripId: id } });
  await tx.tripDestination.deleteMany({ where: { tripId: id } });
  await tx.tripParticipant.deleteMany({ where: { tripId: id } });
  return tx.trip.delete({ where: { id } });
}

export async function deleteTrip(id: number) {
  try {
    const trip = await prisma.$transaction((tx) => deleteTripRows(tx, id));
    closeTrip(id);
    return trip;
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
      throw new TripNotFoundError();
    }
    throw error;
  }
}

export async function addParticipant(tripId: number, data: { userId: number; role: TripParticipantRole }) {
  const existing = await prisma.tripParticipant.findFirst({ where: { tripId, userId: data.userId } });
  if (existing) throw new UserAlreadyInTripError();
  return prisma.tripParticipant.create({ data: { tripId, ...data } });
}

export async function listTripDestinations(tripId: number) {
  return prisma.tripDestination.findMany({
    where: { tripId },
    include: tripDestinationInclude,
    orderBy: { addedAt: 'asc' },
  });
}

/** Any member can propose a destination; each destination appears once per trip. */
export async function addTripDestination(tripId: number, destinationId: number, userId: number) {
  const destination = await prisma.destination.findUnique({ where: { id: destinationId } });
  if (!destination) throw new DestinationNotFoundError();
  try {
    return await prisma.tripDestination.create({
      data: { tripId, destinationId, addedById: userId },
      include: tripDestinationInclude,
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new DestinationAlreadyInTripError();
    }
    throw error;
  }
}

/** Whoever proposed a destination can withdraw it; the owner can remove any. */
export async function removeTripDestination(tripId: number, destinationId: number, userId: number) {
  const link = await prisma.tripDestination.findUnique({
    where: { tripId_destinationId: { tripId, destinationId } },
  });
  if (!link) throw new TripDestinationNotFoundError();
  if (link.addedById !== userId) {
    const owner = await prisma.tripParticipant.findFirst({ where: { tripId, userId, role: 'OWNER' } });
    if (!owner) throw new ForbiddenError();
  }
  await prisma.tripDestination.delete({ where: { id: link.id } });
}
