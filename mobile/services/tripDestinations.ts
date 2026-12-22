import {
  CreateDestinationInput, Destination, destinationsApi, itineraryApi,
} from './api';

/** The destination was created but could not be linked to the trip. */
export class DestinationLinkError extends Error {}

/**
 * Creates a destination and attaches it to a trip.
 *
 * Destination has no direct relation to Trip in the schema: the only way to
 * persist "this destination belongs to this trip" is an ItineraryItem, so a
 * minimal one is created. When a real relation exists, change it only here.
 */
export async function addDestinationToTrip(
  token: string,
  tripId: number,
  input: CreateDestinationInput,
  description: string,
): Promise<Destination> {
  const destination = await destinationsApi.create(token, input);
  try {
    await itineraryApi.create(token, {
      tripId,
      destinationId: destination.id,
      date: new Date().toISOString(),
      name: destination.city,
      description,
    });
  } catch (e: any) {
    throw new DestinationLinkError(e.message);
  }
  return destination;
}
