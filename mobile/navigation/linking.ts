import { Platform } from 'react-native';
import type { LinkingOptions } from '@react-navigation/native';
import type { RootStackParamList } from './types';

/**
 * Addresses for the web app, so reload, back and shared links work. Native
 * keeps its own handling of peert://join links in App.tsx.
 */
export const linking: LinkingOptions<RootStackParamList> | undefined = Platform.OS === 'web' ? {
  prefixes: [],
  config: {
    initialRouteName: 'Home',
    screens: {
      Home: '',
      CreateTrip: 'trips/new',
      TripDetail: { path: 'trips/:tripId', parse: { tripId: Number } },
      AddDestination: { path: 'trips/:tripId/destinations/new', parse: { tripId: Number } },
      Travellers: { path: 'trips/:tripId/travellers', parse: { tripId: Number } },
      JoinTrip: 'join/:code?',
      Recommendations: { path: 'trips/:tripId/suggestions', parse: { tripId: Number } },
      Support: 'help',
    },
  },
} : undefined;
