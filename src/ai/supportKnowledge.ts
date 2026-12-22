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
- After signing up, PeerT emails a 6-digit code to verify the email ("Verifica tu email"). The code lasts 15 minutes; "Resend" sends a new one after a minute. The user can skip it with "Do it later" ("Hacerlo después") and verify later from the home screen. A verified email is only needed to see and accept invitations sent by email; joining with a trip code works without it. If the code email doesn't arrive, check spam, then resend.

## Trips
- Create a trip: home screen, "New trip" ("Nuevo viaje"), then a name, a start date and an end date. Dates are picked from a calendar and the end date cannot be before the start date.
- The home screen lists every trip the user takes part in. Pull down to refresh. Tap a trip to open it.
- Whoever creates a trip is its organizer ("Organizador").

## Travellers and invitations
- Open a trip and tap the number of travellers to see who is in it. Any traveller can invite people from there.
- Invite with the trip code: tap "Share code" ("Compartir código"). Anyone with the code can join from the home screen with "Join with code" ("Unirme con código"). The organizer can generate a new code, and the old one stops working.
- Invite by email: type the address and tap "Send invite" ("Enviar invitación"). The person sees the invitation on their home screen when they log in with that same email, and can accept or decline it. Invitations expire.
- Whoever sent a pending invitation, or the organizer, can cancel it.
- The organizer can remove a traveller. Any other traveller can leave with "Leave trip" ("Salir del viaje"). The organizer cannot leave their own trip in the app. Destinations a person proposed stay in the trip.

## Destinations
- Open a trip and tap "Add destination" ("Agregar destino"), search for a city and tap it. If the city does not appear, use "Enter manually" ("Ingresar a mano").
- Each destination shows who proposed it. Whoever proposed it, or the organizer, can remove it with the X on its card.
- Pilot suggestions: open a trip and tap "Ask the pilot" ("Pregúntale al piloto"). Choose interests and a budget and the pilot suggests destinations. Nothing is added until the user taps "Add to trip" ("Agregar al viaje").
- The pilot's suggestions are written by AI from general knowledge. It has no live prices, availability or weather. There is a daily limit of 10 requests per person.

## Deciding together (voting)
- Open a trip: under "Decide together" ("Decidir juntos"), tap "Start a vote" ("Empezar una votación"). It needs at least two destinations in the trip. All destinations come selected; untick any, then "Start vote" ("Empezar votación"). A trip has one vote in progress at a time.
- To vote, open the vote and tap a destination. Tapping another one changes the vote. Each traveller has one vote.
- Results (percentages and who voted what) appear only after you vote, so nobody just follows the group. Everyone can see how many have voted.
- The vote ends by itself when every traveller has voted. Whoever started it, or the organizer, can end it early with "Close vote now" ("Cerrar votación ahora"), or cancel it while it is undecided.
- A tie starts one more round with only the tied destinations. If it is still tied, the organizer picks one, and everyone sees that the organizer picked it.
- Votes and who is online update live while the screen is open. If someone leaves the trip, their pending vote stops counting.
- Past votes are under "All decisions" ("Todas las decisiones") in the trip.

## Not available in the app yet
Do not give steps for these, and do not promise dates:
- Editing or deleting a trip.
- Shared expenses, bookings, a day-by-day itinerary, maps.
- Booking or paying for anything. PeerT does not sell flights or hotels and does not charge users.
- Resetting a forgotten password, changing the email or name, deleting the account, signing in with Apple or Google.
`;
