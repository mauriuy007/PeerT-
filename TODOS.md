# PeerT — TODOs

Working checklist that mirrors the Notion **Kanban Board** (the source of truth:
<https://app.notion.com/p/95c36f45941d4b1ba23f1ee3aeb35022>). Update Notion first,
then keep this file in sync for in-repo / offline work.

Board statuses: **Backlog → To Do → In Progress → In Review → Done**
(Mauricio moves tickets to *Done* and pushes to GitHub — see `docs/TEAM_WORKFLOW.md`.)

Marks: `[ ]` open · `[x]` done · `[~]` partial / in progress.
Every top-level bullet names its board ticket verbatim; sub-bullets are the concrete steps.

**Related docs**
- Functional requirements still to build → `REQUIREMENTS.md`
- Design system → Notion *“🎨 Design System — Warm Horizon v1”* + Figma `01 · Design System`
- Voting flow → Notion *“🗳️ Democratic Decision — Voting Flow”* + Figma `02 · Voting Flow`
- Prototype → `docs/prototype/index.html` + Notion *“📱 Prototype — Warm Horizon v1”*

---

## Product track

### To Do

- [ ] **Define MVP scope: which flows are demo-ready first** — _High_
  - [ ] Lock the demo path: sign up → create trip → invite → add destination → vote on where to go → see it on the itinerary → add an expense
  - [ ] Decide how far the mobile app must reach before it counts as a real demo (which screens ship, which are stubbed)
  - [ ] Write acceptance criteria per demo flow on the ticket
- [ ] **Replace Google Places API key with a real production key** — _High_
  - [ ] Provision a billed key; restrict by platform + enabled APIs
  - [ ] Decide quota / budget tier (fits the $20–100/mo API budget)
  - [ ] Store in backend env only; never in source control
- [ ] **Prioritize which planned external API integration ships next** — _High_
  - [ ] Rank Mapbox / OpenWeather / ExchangeRate / OpenTripMap / Amadeus / Hotels / dLocal
  - [ ] PM lean on record: Mapbox → OpenWeather → ExchangeRate → OpenTripMap → Amadeus → Hotels → dLocal
  - [ ] Turn the top 1–2 into scoped Development tickets

### Backlog

- [ ] **Define monetization approach** — _Medium_
  - [ ] Free vs paid tiers; subscription vs one-time vs free-with-paid-add-ons
  - [ ] What sits behind the paywall (richer itinerary suggestions? premium destination data?)
  - [ ] Output feeds the dLocal integration scope

---

## Design track

### To Do

- [~] **Review and polish existing Auth screens (Login/Register)** — _Medium_ — spec written 2026-09-05
  - [x] UX spec appended to the ticket + component sheet in Figma `01 · Design System`
  - [x] Re-skin `AuthScreen` / `LoginForm` / `RegisterForm` / `PeerTSplash` to design tokens
  - [x] Bump every text size to the ramp (body ≥ 16, caption ≥ 14)
  - [x] Move all hard-coded Spanish strings to i18n keys
  - [x] Recolour `PilotBadge` + swap the flat splash background for the sunset gradient (app icon still to regenerate)
  - [ ] Add Apple / Google sign-in buttons (backend `/api/auth/social` + `authApi.socialLogin` already exist; no UI yet)
- [~] **Design trip creation & itinerary planning screens** — _High_ — spec written 2026-09-05
  - [x] UX spec appended to the ticket + component sheet in Figma
  - [x] Re-skin `HomeScreen` / `CreateTripScreen` / `TripDetailScreen` / `AddDestinationScreen` + navigator header to tokens + i18n
  - [x] Add presence + a **“Decide together”** entry point on Trip Detail (2026-12-22, with voting v1)
  - [x] Replace the raw `AAAA-MM-DD` text inputs with a real date picker
  - [ ] Design the **Itinerary view** (day-by-day list of `ItineraryItem`s) — not yet designed
- [~] **Democratic group decision — Voting flow (propose · vote · resolve)** — _High_ — designed 2026-09-05
  - [x] Full spec, 4 screens in Figma, clickable prototype
  - [x] Mauricio decided 2026-12-22: WebSocket; first-demo scope (destinations only, single choice, runoff → organiser)
  - [x] Built as voting v1 (In Review) — see *Voting* below

### Backlog

- [ ] **Design expense tracking & splitting UI** — _Medium_
  - [ ] Multi-currency entry, per-person split, “who owes whom” settle-up
  - [ ] Built from Warm Horizon components
- [ ] **Design destination/booking discovery UI (maps, search)** — _Medium_
  - [ ] Map view (Mapbox), place search, POI cards (OpenTripMap), add-to-trip
  - [ ] Booking browse (flights / hotels) once Amadeus + a Hotels API land

---

## Development track

### Done

- [x] **Build mobile Home screen: Trip list + Create Trip flow (wired to backend)** — _High_
  - [x] `HomeScreen`, `CreateTripScreen`, `TripDetailScreen`, `AddDestinationScreen`, `MainNavigator`
  - [x] Wired to `/api/trips`, `/api/destinations`, `/api/itinerary`

### To Do

- [~] **Wire mobile auth screens to backend signup/login endpoints** — _High_ — In Review (awaiting Mauricio)
  - [x] Core wiring done — `LoginForm` / `RegisterForm` call real `/api/auth/login` + `/api/auth/signup` and receive a JWT
  - [x] Persist the token with `expo-secure-store` (`mobile/services/sessionStorage.ts`)
  - [x] Session bootstrap on launch — skip the Auth screen when a stored, unexpired token exists
  - [x] Post-auth navigation into Home — `App.tsx` renders Auth vs `MainNavigator` from `SessionContext` status
  - [x] Logout — “Salir” in the Home header clears the stored token and returns to Auth
  - [x] 401 handling in `api.ts` — any authed call returning 401 signs out and bounces to Auth
- [ ] **Fix Google Places API key + verify placesService end-to-end** — _High_
  - [ ] Depends on the Product ticket *“Replace Google Places API key…”*
  - [ ] Verify `placesService.ts` request/response shape against a real key
  - [ ] Add an error path for quota-exceeded / request-denied

### Backlog

- [ ] **Integrate OpenWeather for destination forecasts** — _Medium_
- [ ] **Integrate ExchangeRate API for multi-currency expenses** — _Medium_
- [ ] **Integrate OpenTripMap for attractions/points of interest** — _Medium_
- [ ] **Integrate Amadeus flights API** — _Medium_
- [ ] **Integrate dLocal payments** — _Low_ — blocked on the monetization decision
- [~] **Set up CI for backend + mobile (build/test on push)** — _Low_ — workflow committed (`.github/workflows/ci.yml`), runs once pushed
  - [x] Backend: `tsc --noEmit` on push / PR (no tests exist yet)
  - [x] Mobile: `tsc --noEmit` + Expo config check
  - [x] gitleaks secret scan over full history

---

## Not yet on the board — surfaced by the design round (PM to triage & ticket)

Everything below came out of the Warm Horizon design work and the voting spec. It is
**not** yet on the Kanban board; PM to size and add.

- [x] **Design tokens module** — `mobile/theme/tokens.ts` from the palette / type / spacing spec; no raw hex anywhere after
- [x] **i18n infrastructure** — `react-i18next` + `expo-localization`, `en` + `es` string files, pseudo-locale expansion test
- [x] **Lucide icon set** — add `lucide-react-native`; replace text-/emoji-only affordances (`+ Nuevo viaje`, back arrows, …)
- [~] **Logo recolour** — `PilotBadge.tsx` + `PeerTSplash.tsx` fills + splash gradient done; regenerate `assets/icon.png` + Android adaptive icons still open
- [~] **Presence component set** — online dot on Travellers, "n online now" + voter initials + "Your vote" tag on the vote screen (v1); a reusable `AvatarStack` / `PresenceBar` still open
- [~] **Voting** — v1 In Review (2026-12-22)
  - [x] Backend: `Poll` / `PollOption` / `Vote`, one undecided poll per trip, single choice, auto-resolve when all voted, close early, runoff → organiser picks, round-checked votes, leavers stop counting
  - [x] Realtime: WebSocket `/api/ws` (`ws`), channel per trip, presence, notify-only events (clients re-fetch)
  - [x] Mobile: "Decide together" on Trip Detail · Decisions · New vote · Vote screen with live results, toasts and outcomes
  - [ ] Second pass: ACTIVITY / DATE polls, approval (multi-choice), weighted / coin-flip tie-break, one veto per trip, close at a set time
  - [ ] "Add to trip" for the winner (itinerary entry) once the itinerary is in scope
  - [ ] Shared pub/sub (e.g. Redis) behind `publish()` before running more than one backend instance
- [~] **Participants & invites** — In Review (awaiting Mauricio)
  - [x] Invite by email (Resend; logged when `RESEND_API_KEY` is empty) + in-app pending invites on Home
  - [x] Trip join code + share sheet + `peert://join/<code>` deep link + "Join with code" screen
  - [x] **Travellers** screen: role, "You", pending invites, owner removes / member leaves
  - [x] Online status (dot on Travellers, from the voting WebSocket)
  - [x] **Email verification** (option A, In Review) — 6-digit code by email on sign-up; email invites need a verified email; email change re-verifies; Apple/Google count as verified and take over unverified look-alike accounts
  - [ ] Revoke sessions on account takeover / password change (JWTs stay valid until expiry: needs a token version)
  - [ ] "Forgot password" (reuse the verification-code email)
  - [ ] Resend: verify a sending domain so emails reach any recipient (key configured; test mode only delivers to the Resend account owner)
- [ ] **Expenses — mobile UI** — list / add / split / settle-up; backend CRUD exists, no screens
- [ ] **Itinerary — mobile UI** — day-by-day view + reorder; backend CRUD exists, no screens
- [ ] **Bookings — mobile UI** — list / add; backend CRUD exists, no screens
- [ ] **Trip management gaps** — edit trip, delete trip, leave trip, per-participant role display (mobile `api.ts` has no `update` / `delete` calls)
- [~] **AI: pilot suggestions + support agent** — In Review (awaiting Mauricio); see `REQUIREMENTS.md` § `FR-AI`
  - [x] Backend endpoints, daily limits, kill switch, support tables
  - [x] Mobile: suggestions screen, support chat, consent (en / es)
  - [ ] Claude API key + monthly spend limit, then run `scripts/ai-eval.ts`
  - [ ] Mauricio reviews `src/ai/supportKnowledge.ts`
  - [ ] Mention Anthropic and 30-day data retention in the privacy policy
