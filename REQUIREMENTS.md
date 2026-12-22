# PeerT — Functional Requirements (still to implement)

Scope: this document lists the functional requirements that are **not yet built**.
Requirements already met are out of scope here — for reference, what exists today is:

- **Backend:** JWT auth (signup / login / social), full CRUD REST endpoints for
  User, Trip, Booking, Expense, ItineraryItem, Destination (per `README.md`),
  Google Places wired in `placesService.ts` (needs a real key), Docker Postgres.
- **Mobile:** splash, auth screens wired to the real endpoints (JWT returned),
  and Home / Create Trip / Trip Detail / Add Destination screens wired to
  `/api/trips`, `/api/destinations`, `/api/itinerary`.

Everything below is what remains. Most core entities already have backend CRUD, so
the majority of gaps are **mobile UI + business logic on top of existing endpoints**,
plus three genuinely new areas: the design-system implementation, group voting, and
real-time presence.

**Legend** — Priority: `P1` (MVP-blocking) · `P2` (needed soon) · `P3` (later).
Each requirement notes the Kanban ticket it maps to, or `not ticketed`.

---

## 1. Design system & app shell — `FR-DS`

Implements Notion *“🎨 Design System — Warm Horizon v1”*.

**FR-DS-1 — Design token module** · P1 · _not ticketed_
Provide `mobile/theme/tokens.ts` exporting the full palette, type ramp, radius,
spacing and elevation values from the spec as a typed object.
*Acceptance:* no component references a raw hex value or magic number; all styling
reads from tokens; a snapshot lists every token in use.

**FR-DS-2 — Re-skin existing screens** · P1 · _tickets: “Review and polish existing Auth screens”, “Design trip creation & itinerary planning screens”_
Restyle `AuthScreen`, `LoginForm`, `RegisterForm`, `PeerTSplash`, `HomeScreen`,
`CreateTripScreen`, `TripDetailScreen`, `AddDestinationScreen` and the navigator
header to tokens and the type ramp.
*Acceptance:* body text ≥ 16 px and captions ≥ 14 px on every screen; controls are
52 px tall with 16 px radius; screens render only from tokens; visual review passes
against Figma `01 · Design System`.

**FR-DS-3 — Logo & splash recolour** · P2 · _not ticketed_
Recolour `PilotBadge.tsx` and `PeerTSplash.tsx` to the warm palette; replace the
flat splash background with the peach→coral gradient; regenerate `assets/icon.png`
and the Android adaptive icons.
*Acceptance:* splash shows the gradient; mascot uses teal cap / coral stripe /
sand face / coral-tint lenses; app icon updated on both platforms.

**FR-DS-4 — Icon set** · P2 · _not ticketed_
Add `lucide-react-native`; replace text- and emoji-only affordances with icons on a
24 px grid, 2 px rounded stroke.
*Acceptance:* “add” / “back” / “close” / “calendar” / “users” actions use Lucide
icons with `accessibilityLabel`s.

**FR-DS-5 — Presence component set** · P1 · _not ticketed_
Build reusable `AvatarStack`, `PresenceBar`, `VoteStatusChip`, `LiveDot` and a
“You” tag per the spec.
*Acceptance:* each component renders online / offline / overflow states; used on
Trip Detail and every poll screen; driven by a trip-members + presence source
(see `FR-RT`).

---

## 2. Authentication & session — `FR-AUTH`

**FR-AUTH-1 — Persistent session** · P1 · _ticket: “Wire mobile auth screens to backend signup/login endpoints”_
Persist the JWT with `expo-secure-store` after login / signup.
*Acceptance:* killing and reopening the app while logged in keeps the user signed
in; the token is not in `AsyncStorage` or memory-only.

**FR-AUTH-2 — Session bootstrap** · P1 · _same ticket_
On launch, read the stored token; if present and valid, skip the Auth screen and
go straight to Home.
*Acceptance:* a logged-in user never sees the Auth screen on a warm start; an
invalid / expired token routes to Auth.

**FR-AUTH-3 — Post-auth navigation** · P1 · _same ticket_
Wire `onAuthenticated` to navigate into the authenticated navigator instead of the
current in-memory `useState` handoff in `App.tsx`.
*Acceptance:* successful login / signup lands on Home via React Navigation.

**FR-AUTH-4 — Logout** · P1 · _same ticket_
Provide a logout action that clears the stored token and returns to Auth.
*Acceptance:* after logout, protected API calls are not attempted and the Auth
screen is shown.

**FR-AUTH-5 — 401 handling** · P1 · _same ticket_
In `api.ts` `request()`, on a 401 from any authenticated call, clear the session
and route the user back to Auth.
*Acceptance:* an expired token during use bounces to Auth rather than failing
silently; the user can log back in and resume.

**FR-AUTH-6 — Social sign-in UI** · P2 · _not ticketed_
Add Apple and Google sign-in buttons to the auth screens, calling the existing
`authApi.socialLogin` → `POST /api/auth/social`.
*Acceptance:* both providers complete the OAuth flow and return an app session;
falls back cleanly if cancelled.

**FR-AUTH-7 — Password reset** · P3 · _not ticketed_
“Forgot password” flow: request a reset by email, set a new password via a
tokenised link.
*Acceptance:* a user who forgot their password can regain access without support;
reset tokens are single-use and expire. _(Needs a backend endpoint + a reset-token
field — not in the schema today.)_

**FR-AUTH-8 — Email verification** · P3 · _not ticketed_
Verify email on signup before granting full access (or before inviting others).
*Acceptance:* unverified accounts are flagged; a resend action exists.

---

## 3. Trips — `FR-TRIP`

**FR-TRIP-1 — Edit trip** · P2 · _not ticketed_
Edit a trip’s name and dates from Trip Detail (backend `PUT /api/trips/:id`
exists; no mobile call or UI).
*Acceptance:* changes persist and reflect on Home; date validation matches
create.

**FR-TRIP-2 — Delete / leave trip** · P2 · _not ticketed_
Owner can delete a trip; a member can leave it.
*Acceptance:* deleting removes it for all participants; leaving removes only the
current user; confirmation required.

**FR-TRIP-3 — Date pickers** · P2 · _ticket: “Design trip creation & itinerary planning screens”_
Replace the raw `AAAA-MM-DD` `TextInput`s in Create Trip / Add Destination with a
native date picker; end date cannot precede start date.
*Acceptance:* invalid ranges are impossible to submit; dates display in the trip
locale via `Intl`, not hard-coded `es-ES`.

**FR-TRIP-4 — Trip roles surfaced** · P2 · _not ticketed_
Show OWNER / MEMBER roles in the UI and gate owner-only actions (edit, delete,
close a poll) accordingly.
*Acceptance:* a member cannot see or trigger owner-only controls.

---

## 4. Participants & invitations — `FR-PART`

**FR-PART-1 — Travellers screen** · P1 · _not ticketed_
List every participant with avatar, name, role and online status; “You” tagged.
*Acceptance:* reachable from Trip Detail in ≤ 2 taps; reflects live presence.

**FR-PART-2 — Invite by email / link** · P1 · _not ticketed_
Invite someone to a trip by email or a shareable link; show pending invites.
*Acceptance:* an invited person can join and appears as a participant; a pending
invite is visible until accepted; invite completes in ≤ 3 taps.
_(Backend has `POST /api/trips/:id/participants` for adding an existing user by id;
an invite / pending-invite concept and endpoint are still needed.)_

**FR-PART-3 — Remove participant** · P2 · _not ticketed_
Owner can remove a participant.
*Acceptance:* removed users lose access; their past votes / expenses are retained
but attributed as “former member”.

---

## 5. Destinations & discovery — `FR-DEST`

**FR-DEST-1 — Real place search on Add Destination** · P1 · _tickets: “Fix Google Places API key…”, “Replace Google Places API key…”_
Replace the manual city / country / lat / long / timezone form with Places
autocomplete backed by a working production key; the selected place fills all
fields.
*Acceptance:* a user types a city, picks a result, and the destination is created
without hand-entering coordinates; quota / denied errors are handled.

**FR-DEST-2 — First-class trip↔destination link** · P2 · _not ticketed_
Persist “this destination belongs to this trip” directly, not via a synthetic
`ItineraryItem` as the mobile app does today.
*Acceptance:* a destination can be attached to a trip without creating a fake
itinerary entry; Trip Detail reads the real relation. _(Needs a schema change or a
dedicated join.)_

**FR-DEST-3 — Destination discovery UI** · P2 · _ticket: “Design destination/booking discovery UI (maps, search)”_
Map view (Mapbox) with search, POI cards (OpenTripMap), and add-to-trip.
*Acceptance:* a user can browse a map, see attractions for a destination, and add
one to the trip.

---

## 6. Itinerary — `FR-ITIN`

**FR-ITIN-1 — Itinerary view** · P1 · _ticket: “Design trip creation & itinerary planning screens”_
Day-by-day list of `ItineraryItem`s grouped by date, per destination.
*Acceptance:* items show name, time, destination; grouped by day across the trip
range; empty days are visible.

**FR-ITIN-2 — Add / edit / delete itinerary item** · P1 · _not ticketed_
Create an item with date, destination, name, description; edit and delete it
(backend CRUD exists; no mobile UI beyond the auto-created stub).
*Acceptance:* items persist and appear in the day view; deleting one does not
orphan its expenses.

**FR-ITIN-3 — Reorder within a day** · P3 · _not ticketed_
Drag to reorder items within a day.
*Acceptance:* order persists. _(Needs an order field.)_

---

## 7. Expenses — `FR-EXP`

**FR-EXP-1 — Expense list & add** · P1 · _ticket: “Design expense tracking & splitting UI”_
Per-trip expense list with add (amount, currency, category, date, name,
description, optional itinerary link). Backend CRUD exists; no mobile UI.
*Acceptance:* expenses persist per trip; totals show per category and overall.

**FR-EXP-2 — Split between participants** · P1 · _same ticket_
Split an expense evenly or by custom shares across selected participants.
*Acceptance:* each expense records who owes what; a “who owes whom” settle-up
summary is derived. _(Needs a share / split model — not in the schema today.)_

**FR-EXP-3 — Multi-currency normalisation** · P2 · _ticket: “Integrate ExchangeRate API…”_
Convert every expense to the trip’s base currency using live rates for display and
settle-up.
*Acceptance:* a trip with EUR + USD expenses shows a correct combined total in the
base currency; the rate and as-of date are shown.

**FR-EXP-4 — Settle-up** · P2 · _same ticket as FR-EXP-2_
Show minimal transfers to settle all balances; mark a transfer as paid.
*Acceptance:* balances reach zero after all suggested transfers are marked paid.

---

## 8. Bookings — `FR-BOOK`

**FR-BOOK-1 — Booking list & add** · P2 · _not ticketed_
Per-trip list of bookings (flight / hotel / car / event) with provider, reference,
amount, currency, status. Backend CRUD exists; no mobile UI.
*Acceptance:* bookings persist per trip and show status; confirmed vs pending is
visually distinct.

**FR-BOOK-2 — Flight search** · P3 · _ticket: “Integrate Amadeus flights API”_
Search flights and attach an offer as a booking.
*Acceptance:* a user can search by route + date and save a result as a PENDING
booking.

**FR-BOOK-3 — Hotel search** · P3 · _not ticketed (no Hotels API ticket yet)_
Search accommodation by destination and attach as a booking.
*Acceptance:* results show price and basic info; one can be saved as a booking.

---

## 9. Democratic group decisions / voting — `FR-VOTE`

Implements Notion *“🗳️ Democratic Decision — Voting Flow”*. **v1 built 2026-12-22**
(In Review): Mauricio chose WebSocket and the first-demo scope — destination polls,
single choice, close when all voted (or early by creator / owner), one runoff, then the
organiser picks. FR-VOTE-1, 2, 4, 5, 6 are covered at that scope; FR-VOTE-3 (propose an
option mid-poll), 7 (weighted / coin flip), 8 (veto) and 9 (write back to the itinerary)
are still open, as are ACTIVITY / DATE polls and approval voting.

**FR-VOTE-1 — Data model** · P1 · _not ticketed_
Add `Poll`, `PollOption`, `Vote`, `Veto` models + migration (shapes in the spec).
*Acceptance:* a poll belongs to a trip, has a type (DESTINATION / ACTIVITY / DATE),
a status (OPEN / RUNOFF / CLOSED), a close rule, a quorum, a tie-break strategy and
a round counter; one vote per user per round unless multi-select; one veto per user
per trip.

**FR-VOTE-2 — Create a poll** · P1 · _not ticketed_
Any participant creates a poll: type → question → ≥ 2 options → tie-break rule,
with toggles for “others may add options” and “everyone must vote”.
*Acceptance:* creating a poll takes ≤ 2 taps from the Decisions screen; the poll
appears for all participants.

**FR-VOTE-3 — Propose an option** · P1 · _not ticketed_
Add an option to an open poll when the poll allows it.
*Acceptance:* the new option is attributed and appears live for everyone.

**FR-VOTE-4 — Cast / change a vote** · P1 · _not ticketed_
Vote by selecting an option (single-choice) or several (approval mode); a later
vote replaces the earlier one within the round.
*Acceptance:* voting is 1 tap; results (counts + who) are hidden from a user until
they have voted; the change is broadcast live.

**FR-VOTE-5 — Live results** · P1 · _not ticketed_
Per option: a result bar in a categorical colour, percentage, count, and the
avatars of that option’s voters.
*Acceptance:* bars and avatars update within ~1 s of another member voting; a
progress indicator shows “n of m voted”.

**FR-VOTE-6 — Close & resolve** · P1 · _not ticketed_
Auto-close when quorum is met (or at a set time); the owner can close early.
A clear winner (quorum + margin) resolves; a tie opens a runoff round with only the
tied options.
*Acceptance:* closing produces either a winner or a runoff; a runoff carries only
tied options and starts a new round.

**FR-VOTE-7 — Tie-break** · P2 · _not ticketed_
If a runoff is still tied, apply the strategy chosen at creation: organiser
decides / weighted (owner ×2, runoff only) / coin flip (random, shown as such).
*Acceptance:* the rule was visible to all before voting started; the resolution is
attributed and logged.

**FR-VOTE-8 — Limited veto** · P2 · _not ticketed_
Each participant has one veto per trip; using it on a winning option drops that
option and forces a runoff without it; the veto is public.
*Acceptance:* a member cannot veto twice in a trip; the veto and its user are
shown to everyone.

**FR-VOTE-9 — Write the outcome to the trip** · P1 · _not ticketed_
On a resolved poll, “Add to trip” writes the result: DESTINATION → destination +
itinerary entry, DATE → trip start / end, ACTIVITY → itinerary entry.
*Acceptance:* accepting a result updates the trip data and the relevant screen
reflects it.

---

## 10. Real-time & presence — `FR-RT`

**FR-RT-1 — Realtime channel** · P1 · _not ticketed_
Server-Sent Events endpoint(s) that broadcast trip and poll changes
(`option.added`, `vote.changed`, `status.changed`, `presence.changed`).
*Acceptance:* two clients on the same poll see each other’s votes without a manual
refresh; a dropped connection reconnects and re-syncs.

**FR-RT-2 — Presence** · P1 · _not ticketed_
Track which trip members are currently online.
*Acceptance:* PresenceBar shows an accurate “m online now”; a member going
offline updates within a reasonable window.

**FR-RT-3 — Offline fallback** · P2 · _not ticketed_
When realtime is unavailable, fall back to poll-on-focus + pull-to-refresh (the
pattern `HomeScreen` already uses).
*Acceptance:* the app is fully usable with realtime disabled, just less live.

---

## 11. External integrations — `FR-EXT`

Each: implement a service in `src/services`, add config, expose endpoints, handle
quota / failure, cache where sensible.

| ID | Integration | Purpose | Priority | Ticket |
|----|-------------|---------|----------|--------|
| FR-EXT-1 | **Google Places** (fix key) | Destination search / autocomplete | P1 | “Fix Google Places API key + verify placesService end-to-end” |
| FR-EXT-2 | **Mapbox** | Maps, geocoding, routing, place autocomplete | P2 | _not ticketed_ (README lists it first) |
| FR-EXT-3 | **OpenWeather** | Current weather + forecast per destination, aligned to trip dates | P2 | “Integrate OpenWeather for destination forecasts” |
| FR-EXT-4 | **ExchangeRate API** | Currency conversion for budgets + shared expenses | P2 | “Integrate ExchangeRate API for multi-currency expenses” |
| FR-EXT-5 | **OpenTripMap** | Attractions / POIs to enrich destinations + suggest activities | P2 | “Integrate OpenTripMap for attractions/points of interest” |
| FR-EXT-6 | **Amadeus** | Flight search, airport / airline data, IATA validation | P3 | “Integrate Amadeus flights API” |
| FR-EXT-7 | **Hotels API** | Accommodation search / availability / price | P3 | _not ticketed_ |
| FR-EXT-8 | **dLocal** | Payments + subscriptions, webhook events | P3 | “Integrate dLocal payments” (blocked on monetization) |

*Acceptance (per integration):* documented endpoint(s); config via env; graceful
handling of rate-limit / auth / downtime; no secret in source; a smoke test.

---

## 12. Monetization & payments — `FR-PAY`

**FR-PAY-1 — Tier model** · P2 · _ticket: “Define monetization approach”_
Decide and document the model (free / paid tiers, what’s gated) as a prerequisite
to any billing code.

**FR-PAY-2 — Subscription flow** · P3 · _ticket: “Integrate dLocal payments”_
Purchase / manage a subscription via dLocal; handle webhook payment events;
reflect entitlement in the app.
*Acceptance:* a user can subscribe, see their status, and cancel; a failed payment
degrades gracefully; webhooks are verified.

---

## 13. Internationalisation & accessibility — `FR-I18N`

**FR-I18N-1 — i18n infrastructure** · P1 · _not ticketed_
Add `react-i18next` + `expo-localization`; extract every hard-coded string to keys;
ship `en` + `es`; structure for `pt` + `fr`.
*Acceptance:* switching device language flips all UI copy; no string literals in
components; a pseudo-locale (+40% length) does not break layout.

**FR-I18N-2 — Locale-aware formatting** · P1 · _not ticketed_
Format dates, numbers and currency via `Intl` with the trip / device locale.
*Acceptance:* no hard-coded `es-ES`; a trip viewed in `en` shows English month
names and local number formats.

**FR-I18N-3 — Accessibility baseline** · P2 · _not ticketed_
Every interactive element has an `accessibilityLabel` + `accessibilityRole`; hit
targets ≥ 48 px; layout survives font scale up to 1.3×; contrast meets WCAG AA.
*Acceptance:* a screen reader can complete the core flows; text scaling does not
clip content.

**FR-I18N-4 — RTL readiness** · P3 · _not ticketed_
Use logical `start` / `end`, mirror directional icons, honour `I18nManager`.
*Acceptance:* forcing RTL does not visually break the main screens.

---

## 14. Platform / DevOps — `FR-OPS`

**FR-OPS-1 — CI** · P2 · _ticket: “Set up CI for backend + mobile (build/test on push)”_
On push / PR: backend `tsc --noEmit` + tests; mobile `tsc --noEmit` + Expo config
check.
*Acceptance:* a failing type-check or test blocks merge; green on `main`.

**FR-OPS-2 — Backend test coverage** · P2 · _not ticketed_
Add unit / integration tests for auth, trip, expense-split and (later) poll-tally
logic.
*Acceptance:* the state machines (session, voting close / runoff / veto, settle-up)
have tests covering the edge cases.

**FR-OPS-3 — Secrets & config hygiene** · P1 · _overlaps several tickets_
All API keys and `JWT_SECRET` come from env; `.env` is git-ignored; no key in the
repo history going forward.
*Acceptance:* a secret scan of the working tree is clean; `.env.example` documents
every required var.

**FR-OPS-4 — Error & crash reporting** · P3 · _not ticketed_
Client-side error boundary + crash / error reporting; server-side structured
logging.
*Acceptance:* an unhandled error shows a recoverable screen, not a white screen,
and is reported.

---

## 15. AI — `FR-AI`

Approved by Mauricio on 2026-12-22: the pilot's destination suggestions and the
support agent. Both are implemented and awaiting review.

**FR-AI-1 — Pilot destination suggestions** · P2 · _In Review_
From a trip, a member picks interests and a budget and the pilot suggests 3–5
destinations with a reason and a trade-off. Suggests only; the user adds them.
*Acceptance:* invalid and duplicate places are dropped; no live prices or
availability are claimed; non-members get 403; daily limit per user.

**FR-AI-2 — Support agent** · P2 · _In Review_
An in-app chat answers questions about PeerT and the customer's own trips, and
raises a ticket when a person is needed.
*Acceptance:* never reads another user's data; says so when it doesn't know; at most
one ticket per conversation; signed-in users only.

**FR-AI-3 — AI consent** · P1 · _In Review_
Before the first use, explain what is sent to Anthropic and ask for permission
(App Store guideline 5.1.2(i)).

### Later, not approved

**FR-AI-4 — Decision facilitation** — the pilot sums up positions and proposes a
middle ground on ties. The group still votes. Best next step once voting exists.

**FR-AI-5 — Create a trip by typing** — “Lisbon with 4 friends in May” fills the form.

**FR-AI-6 — Itinerary drafting** — drafts the group accepts or rejects one by one.

**FR-AI-7 — Expenses from a receipt photo** — with the expenses module.

**FR-AI-8 — Proactive nudges** — weather, price drops, missing bookings.

*Constraints for all of the above:* server-side only; per-endpoint tool allowlist;
monthly spend cap; every write goes through the normal confirm-in-UI path; the agent
never touches payments; all output is identified as AI.
