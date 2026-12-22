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
      Decisions: { path: 'trips/:tripId/decisions', parse: { tripId: Number } },
      CreatePoll: { path: 'trips/:tripId/decisions/new', parse: { tripId: Number } },
      Poll: { path: 'trips/:tripId/decisions/:pollId', parse: { tripId: Number, pollId: Number } },
      JoinTrip: 'join/:code?',
      Recommendations: { path: 'trips/:tripId/suggestions', parse: { tripId: Number } },
      Support: 'help',
      // `sent` only matters right after sign-up; a reload asks the server.
      VerifyEmail: { path: 'verify-email', stringify: { sent: () => '' } },
    },
  },
} : undefined;
