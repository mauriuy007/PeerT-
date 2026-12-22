export type RootStackParamList = {
  Home: undefined;
  CreateTrip: undefined;
  TripDetail: { tripId: number };
  AddDestination: { tripId: number };
  Recommendations: { tripId: number };
  Support: undefined;
};
