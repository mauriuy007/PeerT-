# PeerT — Travel Companion Backend

PeerT is a travel companion application designed to help users plan, organize, and manage their trips in a single place.

This repository contains the **backend service**, built with **Node.js and TypeScript**. The backend is responsible for handling business logic, integrations with external travel-related APIs, and user-specific data management.

---

## 🚀 Project Vision

PeerT aims to become a smart travel assistant that helps users:

- Organize trips and destinations
- Plan itineraries and activities
- Track expenses and bookings
- Retrieve contextual travel information such as weather, currency exchange, and flight options
- Compare travel options and offers based on user preferences

---

## 🧱 Architecture

The backend follows a standard layered Node.js architecture:

```
src/
├── routes/        # Route definitions and middleware wiring
├── controllers/   # Request/response handling
├── services/      # Business logic
├── data/          # Prisma client
├── middlewares/   # Validation and auth middlewares
├── validators/    # Joi schemas
├── errors/        # Custom error classes
└── types/         # TypeScript type extensions
```

---

## 📐 Data Model

![Domain Class Diagram](docs/diagram.png)

---

## 🛠️ Tech Stack

- **Runtime:** Node.js + TypeScript
- **Framework:** Express 5
- **ORM:** Prisma (PostgreSQL)
- **Auth:** JWT + bcrypt
- **Validation:** Joi
- **Dev:** nodemon + ts-node
- **Infra:** Docker

---

## ⚙️ Getting Started

### Prerequisites

- [Docker](https://www.docker.com/products/docker-desktop)
- Node.js 18+

### 1. Clone and install

```bash
git clone https://github.com/mauriuy007/PeerT-
cd PeerT-
npm install
```

### 2. Set up environment variables

```bash
cp .env.example .env
```

The defaults in `.env.example` already match the Docker Compose config, so no changes needed for local development.

### 3. Start the database

```bash
docker compose up -d
```

### 4. Run migrations

```bash
npx prisma migrate dev --name init
```

### 5. Start the server

```bash
npm run dev
```

The API will be available at `http://localhost:3000`.

### 6. Run the app (iOS, Android and web)

One codebase and one design for the three. From `mobile/`, after `npm ci`:

```bash
npx expo run:ios
npx expo run:android   # needs JDK 17 and the Android SDK
npx expo start --web   # http://localhost:8081
```

Rebuild the native apps whenever native dependencies or `app.json` change (`npx expo prebuild --clean`).

| Variable (`mobile/`) | Description | Default |
|---|---|---|
| `EXPO_PUBLIC_API_URL` | API address | Local backend |
| `EXPO_PUBLIC_WEB_URL` | Public web address, used in invite links | _(empty)_ |

`EXPO_PUBLIC_*` values are baked into the bundle, so never put secrets there. Use `npx expo export --clear` after changing them.

**Web session:** browsers send `X-PeerT-Client: web` and get an httpOnly cookie instead of a token; the native apps keep using `Bearer`. Serve the web app and the API from the same site (`app.x.com` + `api.x.com`), over HTTPS in production.

---

## 🔑 Environment Variables

| Variable | Description | Example |
|---|---|---|
| `PORT` | Port the server listens on | `3000` |
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://peert:peert@localhost:5432/peert` |
| `JWT_SECRET` | Secret used to sign JWT tokens | `change_this_in_production` |
| `JWT_EXPIRES_IN` | Token expiration time | `7d` |
| `GOOGLE_PLACES_API_KEY` | Google Places API (New) + Time Zone API key, backend-only | _(empty until provisioned)_ |
| `PLACES_MOCK` | `true` serves an offline city list instead of Google Places (dev/demo) | `false` |
| `RESEND_API_KEY` | Resend API key for invite and verification emails; empty logs emails instead of sending | _(empty)_ |
| `EMAIL_FROM` | Sender for emails (domain must be verified in Resend to reach any recipient) | `PeerT <onboarding@resend.dev>` |
| `EMAIL_LOG_CODES` | Dev only: print verification codes to the console when the email wasn't sent. Ignored with `NODE_ENV=production` | `false` |
| `WEB_ORIGINS` | Comma-separated web app origins allowed to call the API with the session cookie | `http://localhost:8081` |
| `ANTHROPIC_API_KEY` | Claude API key for the pilot and support agent, backend-only | _(empty until provisioned)_ |
| `AI_ENABLED` | `false` turns every AI endpoint off (503) | `true` |
| `APPLE_CLIENT_IDS` | Comma-separated Apple bundle/Services IDs accepted as token audience; empty disables Apple sign-in | `com.example.peert` |
| `GOOGLE_CLIENT_IDS` | Comma-separated Google OAuth client IDs accepted as token audience; empty disables Google sign-in | `123-abc.apps.googleusercontent.com` |

---

## 📡 API Endpoints

All endpoints except `/api/auth/*` require a `Bearer` token in the `Authorization` header.

### Auth
| Method | Endpoint | Description | Auth |
|---|---|---|---|
| `POST` | `/api/auth/signup` | Register a new user `{ email, password, name, lastName, lang? }`; emails a verification code | No |
| `POST` | `/api/auth/login` | Login and get token | No |
| `POST` | `/api/auth/logout` | Clear the web session cookie | No |

### Users
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/users/me` | Get your own account (`:id` must be your own id) |
| `PUT` | `/api/users/me` | Update your own name / last name / email (a new email must be verified again) |
| `POST` | `/api/users/me/email-verification` | Email a 6-digit code `{ lang? }` (60 s between codes, 6/hour) |
| `POST` | `/api/users/me/email-verification/confirm` | Verify with `{ code }` (15 min, 5 tries per code) |
| `DELETE` | `/api/users/me` | Delete your own account. Shared trips pass to the longest-standing member; trips left empty are deleted |

### Trips
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/trips` | List all trips |
| `GET` | `/api/trips/:id` | Get trip by ID |
| `POST` | `/api/trips` | Create a trip |
| `PUT` | `/api/trips/:id` | Update a trip |
| `DELETE` | `/api/trips/:id` | Delete a trip |
| `POST` | `/api/trips/:id/participants` | _Deprecated_ — add a user by id (owner) |
| `DELETE` | `/api/trips/:id/participants/:userId` | Owner removes a participant, or a member leaves (own id) |
| `GET` | `/api/trips/:id/invites` | Pending email invites + the trip's join code (members) |
| `POST` | `/api/trips/:id/invites` | Invite by email `{ email, lang? }` (members; 20/hour per user) |
| `DELETE` | `/api/trips/:id/invites/:inviteId` | Revoke an invite (whoever sent it, or the owner) |
| `POST` | `/api/trips/:id/invite-code/reset` | New join code; the old one stops working (owner) |
| `POST` | `/api/trips/join` | Join with a code `{ code }` (10/min per user) |
| `GET` | `/api/trips/:id/destinations` | Destinations proposed for the trip, with who proposed each (members) |
| `POST` | `/api/trips/:id/destinations` | Propose a destination `{ destinationId }` (members) |
| `DELETE` | `/api/trips/:id/destinations/:destinationId` | Withdraw a destination (whoever proposed it, or the owner) |
| `POST` | `/api/trips/:id/recommendations` | AI destination suggestions from the pilot (read-only, 10 per user per day) |

### Invites (the caller's own)
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/invites` | Pending invites addressed to my account email. Requires a verified email (403 `EMAIL_NOT_VERIFIED`), as do accept/decline |
| `POST` | `/api/invites/:inviteId/accept` | Join the trip |
| `POST` | `/api/invites/:inviteId/decline` | Decline |

### Polls (group votes between a trip's destinations)
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/trips/:id/polls` | The trip's polls, newest first, with progress and winner (members) |
| `POST` | `/api/trips/:id/polls` | Start a poll `{ title, destinationIds[2–12] }` from the trip's destinations; one undecided poll per trip (409 `POLL_ALREADY_OPEN`) |
| `GET` | `/api/polls/:pollId` | Poll, options, your vote, progress. Counts and voters only once you've voted in this round, or once it's decided |
| `POST` | `/api/polls/:pollId/vote` | Vote or change your vote `{ optionId, round }`; a stale `round` gets 409 `POLL_ROUND_CHANGED` |
| `POST` | `/api/polls/:pollId/close` | End voting now (whoever started it, or the owner) |
| `POST` | `/api/polls/:pollId/decide` | Owner picks among the finalists `{ optionId }` when still tied after the runoff |
| `DELETE` | `/api/polls/:pollId` | Cancel an undecided poll (whoever started it, or the owner) |

Rules: single choice; resolves when every current participant has voted. A tie opens one runoff round with only the tied options (`RUNOFF`); a tie after that waits for the owner (`TIED`). Someone leaving the trip stops counting.

### Realtime (`ws://<host>/api/ws`)
One WebSocket per app, a channel per trip. It only notifies; clients re-fetch over REST.
- Auth: the apps send `{ "type": "auth", "token": "<jwt>" }` first; the web app's session cookie works from `WEB_ORIGINS`.
- `{ "type": "subscribe", "tripId": 6 }` (members only) → `presence` (who has the trip open), `poll` (`created` / `changed` / `deleted`, with the actor), `trip` (`members-changed`, `deleted`).
- State is in memory: run one backend instance, or add a shared pub/sub before scaling out.

### Bookings
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/bookings` | List all bookings |
| `GET` | `/api/bookings/:id` | Get booking by ID |
| `POST` | `/api/bookings` | Create a booking |
| `PUT` | `/api/bookings/:id` | Update a booking |
| `DELETE` | `/api/bookings/:id` | Delete a booking |

### Expenses
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/expenses` | List all expenses |
| `GET` | `/api/expenses/:id` | Get expense by ID |
| `POST` | `/api/expenses` | Create an expense |
| `PUT` | `/api/expenses/:id` | Update an expense |
| `DELETE` | `/api/expenses/:id` | Delete an expense |

### Itinerary Items
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/itinerary` | List all itinerary items |
| `GET` | `/api/itinerary/:id` | Get item by ID |
| `POST` | `/api/itinerary` | Create an itinerary item |
| `PUT` | `/api/itinerary/:id` | Update an itinerary item |
| `DELETE` | `/api/itinerary/:id` | Delete an itinerary item |

### Destinations
| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/destinations/search?query=&lang=&sessionToken=` | City autocomplete via Google Places (60/min per user) |
| `POST` | `/api/destinations/from-place` | Get or create a destination from a Places id `{ placeId, lang?, sessionToken? }` |
| `GET` | `/api/destinations` | List all destinations |
| `GET` | `/api/destinations/:id` | Get destination by ID |
| `POST` | `/api/destinations` | Create a destination |

---

## 🤖 AI features

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/trips/:id/recommendations` | Suggests 3–5 destinations. Body: `interests[]`, `budget`, `origin?`, `note?`, `language` |
| `POST` | `/api/support/messages` | Sends a message to the support agent. Body: `message`, `conversationId?` (30 per user per day) |
| `GET` | `/api/support/conversations/:id` | Reads one of the user's own support conversations |

Both run on the backend with Claude Opus 5.6. The pilot only suggests; travellers add what they like. The support agent can read the customer's own trips and raise a ticket, nothing else. It answers from `src/ai/supportKnowledge.ts`: **update that file whenever a feature ships or changes**.

- **Tickets:** there is no admin panel yet. Review them with `npx prisma studio` → `SupportTicket`.
- **Schema:** the support tables need a migration (`npx prisma migrate dev`).
- **Cost:** each call logs tokens and an estimated cost (`[ai] …`). Set a monthly spend limit in the Claude Console.
- **Quality check:** `AI_EVAL_CONFIRM=yes npx ts-node scripts/ai-eval.ts` calls the real, paid API.

---

## 🌍 External APIs & Integrations (Planned)

This project is designed to integrate with multiple third-party APIs to enrich the travel experience, centralizing data from different providers into a single backend (BFF-style architecture).

---

### 🗺️ Mapbox
**Purpose:** Maps, geolocation, and places

**Use cases:**
- Displaying destinations on maps
- Geocoding and reverse geocoding
- Distance and route calculations
- Autocomplete for destinations and places

---

### ✈️ Amadeus
**Purpose:** Flights and aviation data

**Use cases:**
- Airport and airline information
- Flight search and offers
- IATA code validation
- Travel planning support

---

### 🏨 Hotels API
**Purpose:** Accommodation data

**Use cases:**
- Hotel search by destination
- Basic hotel information and availability
- Price comparisons (where available)

---

### 🌦️ OpenWeather
**Purpose:** Weather and forecasts

**Use cases:**
- Current weather per destination
- Forecasts aligned with trip dates
- Weather-based itinerary insights

---

### 🗿 OpenTripMap
**Purpose:** Tourist attractions and points of interest

**Use cases:**
- Discovering landmarks and attractions
- Enriching destinations with cultural and touristic data
- Suggesting activities within a trip itinerary

---

### 💱 ExchangeRate API
**Purpose:** Currency conversion

**Use cases:**
- Budget calculations
- Expense tracking across multiple currencies
- Shared trip expenses

---

### 💳 dLocal
**Purpose:** Payments and subscriptions

**Use cases:**
- Subscription management
- Payment flows
- Webhook-based payment events

---

## 📌 Project Status

Currently in active development. Core backend is functional with authentication, CRUD for all entities, and Docker-based local setup. External API integrations are planned for the next phase.
