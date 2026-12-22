export type RootStackParamList = {
  Home: undefined;
  CreateTrip: undefined;
  TripDetail: { tripId: number };
  AddDestination: { tripId: number };
  Travellers: { tripId: number };
  Decisions: { tripId: number };
  CreatePoll: { tripId: number };
  Poll: { tripId: number; pollId: number };
  /** `code` comes prefilled from a peert://join/<code> link. */
  JoinTrip: { code?: string } | undefined;
  Recommendations: { tripId: number };
  Support: undefined;
  /** `sent`: a code already went out (sign-up), so don't send another on arrival. */
  VerifyEmail: { sent?: boolean } | undefined;
};
