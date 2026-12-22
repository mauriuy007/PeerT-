import { ApiError, CreateDestinationInput, destinationsApi, tripsApi } from './api';
import i18n from '../i18n';

/** Creates a destination and proposes it for a trip. */
export async function addDestinationToTrip(token: string, tripId: number, input: CreateDestinationInput) {
  const destination = await destinationsApi.create(token, input);
  try {
    return await tripsApi.addDestination(token, tripId, destination.id);
  } catch (e) {
    if (e instanceof ApiError && e.status === 409) {
      throw new Error(i18n.t('addDestination.alreadyAdded', { city: input.city }));
    }
    throw e;
  }
}
