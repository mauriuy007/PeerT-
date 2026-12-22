/**
 * What the support agent knows about PeerT. Keep it to what the app does TODAY:
 * the agent answers from this text, so anything wrong here is told to customers.
 * Update it in the same change that ships or removes a feature.
 */
export const SUPPORT_KNOWLEDGE = `# What PeerT does today

PeerT is a mobile app for planning trips with other people. It is in active development.

## Account
- Sign up with first name, last name, email and password. Log in with email and password.
- The session stays open after closing the app. When it expires, the app asks the user to log in again.
- To log out, use the log out button at the top right of the home screen.

## Trips
- Create a trip: home screen, "New trip" ("Nuevo viaje"), then a name, a start date and an end date. Dates are typed as YYYY-MM-DD and the end date must be after the start date.
- The home screen lists every trip the user takes part in. Pull down to refresh. Tap a trip to open it.
- Whoever creates a trip is its owner.

## Destinations
- Open a trip and tap "Add destination" ("Agregar destino"), then fill in city, country, two-letter country code, latitude, longitude and time zone.
- Pilot suggestions: open a trip and tap "Ask the pilot" ("Pregúntale al piloto"). Choose interests and a budget and the pilot suggests destinations. Nothing is added until the user taps "Add to trip" ("Agregar al viaje").
- The pilot's suggestions are written by AI from general knowledge. It has no live prices, availability or weather. There is a daily limit of 10 requests per person.

## Not available in the app yet
Do not give steps for these, and do not promise dates:
- Editing or deleting a trip, leaving a trip, removing a destination.
- Inviting other travellers, voting on destinations.
- Shared expenses, bookings, a day-by-day itinerary, maps, searching for places by name.
- Booking or paying for anything. PeerT does not sell flights or hotels and does not charge users.
- Resetting a forgotten password, changing the email or name, deleting the account, signing in with Apple or Google.
`;
