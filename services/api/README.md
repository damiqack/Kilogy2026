# @kilogy/api

Node + TypeScript API gateway (port 4100). It sits between the web app and the Python AI engine:
it collects carrier rates, asks the AI engine to rank them, and stores the result.

## Run

Requires Node 20+. Start the AI engine first (`services/ai-engine`, port 4200).

```bash
npm install
npm run dev      # http://localhost:4100
npm test         # unit tests (use a fake AI engine, so Python isn't needed)
```

Set `AI_ENGINE_URL` or `API_PORT` in the repo's `.env` to change the defaults.

### With Docker

From the repo root, this starts the AI engine and the API together (the API waits until the
engine is healthy):

```bash
docker compose up --build
```

Inside Docker the API reaches the engine at `http://ai-engine:4200` (set in `docker-compose.yml`).
Both services are still published on `localhost:4200` and `localhost:4100` for testing.

## Endpoints

| Method | Path | What it does |
|---|---|---|
| GET | `/health` | Liveness check |
| POST | `/v1/quotes` | Get rates from every carrier, rank them with the AI engine, save and return the quote |
| GET | `/v1/quotes/:id` | Fetch a saved quote (status becomes `expired` after 24 h) |
| GET | `/v1/quotes` | List quotes, newest first |
| POST | `/v1/quote-assistant` | Ask Kilogy AI: one chat turn of the public quote helper; extracts quote-form fields (ChatGPT when `OPENAI_API_KEY` is set, scripted questions otherwise) |
| POST | `/v1/inquiries` | Store a quote request or contact message from the public website (rate limited; returns the reference number) |
| GET | `/v1/inquiries` | List website inquiries, newest first (staff session with the quotes permission) |
| POST | `/v1/auth/login` | Staff sign-in with username or email; returns a JWT (5 failed tries lock the account for 15 min) |
| GET / PATCH | `/v1/auth/me` | The signed-in user; update your own profile (username can't change) |
| POST | `/v1/auth/change-password` | Change your password (required after a temporary password) |
| GET / PUT | `/v1/settings/company` | Company name, contact and address (editing needs Settings › Edit) |
| GET / POST | `/v1/staff` | Super admin: list staff; create a staff member with a temporary password |
| PATCH / DELETE | `/v1/staff/:id` | Super admin: edit, change user type, suspend, set personal access, or remove |
| POST | `/v1/staff/:id/reset-password` | Super admin: issue a new temporary password |
| GET | `/v1/staff/directory` | Names and roles for reports (needs Reports › View) |
| GET / PUT | `/v1/access`, `/v1/access/roles/:role` | Super admin: default module permissions (view, create, edit, approve, delete) for admins and agents |
| POST | `/v1/ask` | Ask Kilogy: answers questions from platform data (ChatGPT when `OPENAI_API_KEY` is set, else Claude when `ANTHROPIC_API_KEY` is set, else built-in answers) |
| — | `/v1/hub/*` | KILOGY API Integration Hub: rates, bookings, tracking, schedules, documents, pickups and webhooks across 15 providers (see `docs/INTEGRATION_HUB.md`) |

Example:

```bash
curl -X POST localhost:4100/v1/quotes -H 'Content-Type: application/json' -d '{
  "origin": { "country": "CA", "city": "Montreal" },
  "destination": { "country": "NG", "city": "Lagos" },
  "package": { "weight_kg": 10 },
  "service_type": ["express", "standard"],
  "preferences": { "cost": 0.4, "speed": 0.3, "carbon": 0.2, "reliability": 0.1 }
}'
```

Errors always look like `{ "error": { "code", "message", "details?" } }`:
`validation_error` (400), `not_found` (404), `no_rates` (422), `ai_engine_error` (502),
`ai_engine_unavailable` (503).

## Staff accounts

User types: **Super admin** (everything, including the Integration Hub, Manage staff and Access control),
**Admin** and **Agent** (only the modules their access allows). Only a super admin creates accounts; new staff
get a temporary password and set their own at first sign-in. Accounts are saved to `services/api/data/accounts.json`
(git-ignored; passwords hashed with bcrypt). Delete that file to start over.

Test accounts created on first start (password `kilogy-demo`): `superadmin`, `admin`, `agent`.

## Layout

```
src/
├── server.ts            Starts the HTTP server
├── app.ts               Express app, middleware, error handler (createApp is used by tests)
├── config.ts            Ports, URLs, secrets from .env
├── routes/quotes.ts     /v1/quotes endpoints + request validation (zod)
├── routes/accounts.ts   Sign-in, profile, staff, access and company settings
├── routes/ask.ts        Ask Kilogy (Claude API or built-in answers)
├── accounts/            Accounts file store, permissions, JWT middleware
├── hub/                 Integration Hub: connector contract, registry, 15 provider connectors, /v1/hub routes
├── services/aiEngine.ts Client for the AI engine's POST /v1/decide
├── carriers/
│   ├── types.ts         ICarrierAdapter: the interface every carrier implements
│   ├── mock.ts          Mock DHL, FedEx, UPS, Ethiopian, Canada Post adapters
│   └── index.ts         Carrier registry; swap a mock for a real adapter here
└── lib/                 Errors, IDs, in-memory store (stands in for Postgres)
tests/                   vitest + supertest
```

## Not done yet

- Quotes and the hub still use a dev account (`acct_dev`); staff sign-in only guards the staff routes.
- Storage is in memory and resets on restart until the Postgres schema is in.
- Shipments, tracking, documents and payments endpoints.
