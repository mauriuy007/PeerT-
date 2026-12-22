export type RootStackParamList = {
  Home: undefined;
  CreateTrip: undefined;
  TripDetail: { tripId: number };
  AddDestination: { tripId: number };
  Travellers: { tripId: number };
  /** `code` comes prefilled from a peert://join/<code> link. */
  JoinTrip: { code?: string } | undefined;
  Recommendations: { tripId: number };
  Support: undefined;
};
