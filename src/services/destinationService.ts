import { Prisma } from '@prisma/client';
import prisma from '../data/prismaClient';
import { DestinationNotFoundError } from '../errors/notFound';
import * as placesService from './placesService';

export async function createDestination(data: Prisma.DestinationCreateInput) {
  return prisma.destination.create({ data });
}

export async function getDestinationById(id: number) {
  const destination = await prisma.destination.findUnique({ where: { id } });
  if (!destination) throw new DestinationNotFoundError();
  return destination;
}

export async function getAllDestinations() {
  return prisma.destination.findMany();
}

export async function searchDestinations(query: string, opts: placesService.PlacesOptions) {
  return placesService.searchCities(query, opts);
}

/**
 * Destinations from Places are shared by every trip: the first pick creates the
 * row (keyed by the Google place id), later picks reuse it without calling Google.
 */
export async function getOrCreateFromPlace(placeId: string, opts: placesService.PlacesOptions) {
  const existing = await prisma.destination.findUnique({ where: { externalId: placeId } });
  if (existing) return existing;

  const details = await placesService.getDestinationDetails(placeId, opts);

  // upsert: Google may return a canonical id that differs from the one picked,
  // and two users can pick the same city at once.
  return prisma.destination.upsert({
    where: { externalId: details.placeId },
    update: {},
    create: {
      city: details.city,
      country: details.country,
      countryCode: details.countryCode,
      latitude: details.latitude,
      longitude: details.longitude,
      timezone: details.timezone,
      description: details.description,
      externalId: details.placeId,
    },
  });
}
