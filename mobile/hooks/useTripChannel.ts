import { useCallback, useRef, useState } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { useSession } from '../context/SessionContext';
import { subscribeToTrip, type TripEvent } from '../services/realtime';

/**
 * Live notices for a trip while the screen is focused. Screens behind it in the
 * stack don't listen: they re-fetch when they come back into focus anyway.
 * Returns the ids of the travellers who have the trip open right now.
 */
export function useTripChannel(tripId: number, onEvent?: (event: TripEvent) => void) {
  const { token } = useSession();
  const [online, setOnline] = useState<number[]>([]);
  const handler = useRef(onEvent);
  handler.current = onEvent;

  useFocusEffect(
    useCallback(() => {
      const unsubscribe = subscribeToTrip(tripId, token, (event) => {
        if (event.type === 'presence') setOnline(event.userIds);
        if (event.type === 'unsubscribed' && event.reason === 'removed') setOnline([]);
        handler.current?.(event);
      });
      return unsubscribe;
    }, [tripId, token]),
  );

  return { online };
}
