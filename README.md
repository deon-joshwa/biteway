# BiteWay

Online food ordering and delivery platform: a React client (Vite) and an Express REST API backed by MongoDB (Mongoose). Customers browse restaurants, search dishes, keep a cart in localStorage, and check out with cash on delivery at server-calculated prices. Restaurant staff move orders through their statuses; admins manage restaurants and foods.

Working agreements, team roles, and the git flow are in `AGENTS.md` (the source of truth for agents). The API contract is `docs/api.md`; the task board, progress log, and decisions are in `docs/tasks.md`, `docs/progress.md`, and `docs/decisions.md`.

## Prerequisites

- **Node.js 20 LTS or newer** (20 LTS recommended — CI runs Node 20; see Troubleshooting for a Node 26+ client-test quirk) and npm (bundled with Node).
- **MongoDB**, one of:
  - the project's shared **MongoDB Atlas** cluster (free tier) — ask Person A for the connection string privately; your machine's public IP must be allowed under Atlas → Security → Network Access, or connections fail with `bad auth`; or
  - a local MongoDB at `mongodb://127.0.0.1:27017/biteway`.
- Git (contributors also use the GitHub CLI, `gh`, for pull requests).

## Quick start

From the repository root:

1. Install dependencies in both packages:

   ```bash
   npm ci --prefix server
   npm ci --prefix client
   ```

2. Create your environment file (repo root — never commit it):

   ```bash
   cp .env.example .env    # Windows PowerShell: Copy-Item .env.example .env
   ```

   Edit `.env` and set at least:

   - `MONGODB_URI` — the shared Atlas string from Person A (private message only), or `mongodb://127.0.0.1:27017/biteway` for a local MongoDB.
   - `JWT_SECRET` — a long random string of your own. Generate one, for example:
     - PowerShell: `$b=New-Object byte[] 48; [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b); -join ($b | ForEach-Object { $_.ToString('x2') })`
     - macOS/Linux/Git Bash: `openssl rand -hex 48`

   The client needs no `.env` for local development (Vite proxies `/api` to `http://localhost:5000` by default; copy `client/.env.example` to `client/.env` only to override `VITE_API_PROXY_TARGET`).

3. Seed the database (**only once per database, and only one person for the shared DB**):

   ```bash
   npm --prefix server run seed
   ```

   This loads 5 restaurants and 44 foods. ⚠️ Seeding **deletes existing orders, foods, and restaurants in the target database** first. For the shared Atlas database, Person A seeds it — if restaurants already appear after step 5, don't seed again. For a fresh local MongoDB, do run it.

4. Start everything:

   ```bash
   npm run dev
   ```

   This starts the API on <http://localhost:5000> and the client on <http://localhost:5173> (Ctrl+C stops both).

5. Open <http://localhost:5173>, register a customer account in the UI, and place an order. Useful smoke checks: `GET http://localhost:5000/api/restaurants` returns the seeded restaurants; food search works from the home page search field.

## Accounts and roles

- **Customers** self-register in the UI (name, email, password ≥ 8 chars, 10-digit Indian mobile phone).
- **Restaurant staff** and **admin** accounts are not self-registerable. Project maintainers provision them directly in MongoDB (bcrypt-hashed password, `role` set accordingly, and `restaurantId` set for staff). You don't need one to run the customer demo end to end.
- Login issues an httpOnly `SameSite=Lax` cookie (`token`, 24h). Passwords are hashed with bcrypt (cost 12) and never returned by the API.

## Configuration (repo-root `.env`)

| Variable | Default in `.env.example` | Meaning |
|---|---|---|
| `NODE_ENV` | `development` | `production` turns on the cookie `Secure` flag |
| `PORT` | `5000` | API port |
| `MONGODB_URI` | Atlas placeholder | Database connection string (shared string from Person A, or local MongoDB) |
| `JWT_SECRET` | placeholder | Signing secret — always replace with your own random value |
| `CLIENT_ORIGIN` | `http://localhost:5173` | The only origin CORS allows (with credentials) |
| `DELIVERY_FEE_PAISE` | `4000` | Delivery fee in paise (₹40) |
| `FREE_DELIVERY_THRESHOLD_PAISE` | `49900` | Subtotal at/above which delivery is free (₹499) |
| `TAX_PERCENT` | `5` | Tax on the subtotal, rounded to the nearest paisa |
| `MIN_ORDER_PAISE` | `9900` | Default restaurant minimum order in paise (₹99); each restaurant can override it |

All money is integer paise end to end; the server is the only source of truth for prices and totals.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` (root) | Starts the API (with reload) and the Vite client together |
| `npm --prefix server run seed` | Resets + seeds the configured database (see warning above) |
| `npm --prefix server run lint` / `npm --prefix server test` | Server ESLint; Jest unit + API tests (in-memory MongoDB — no Atlas needed) |
| `npm --prefix client run lint` / `npm --prefix client test` | Client ESLint; Vitest component/unit tests |
| `npm --prefix client run build` | Production build of the client |
| `npm run test:e2e` (root) or `npm --prefix client run test:e2e` | Playwright end-to-end test against the real backend (see below) |

## End-to-end tests and database safety

The Playwright e2e (`client/e2e/checkout.spec.js`) runs the full flow — register → browse → add to cart → checkout → confirmation → order history — against the real backend, but in its **own database**:

- It derives the e2e URI from the `MONGODB_URI` in your root `.env` by replacing the database name, and **refuses to run unless the database is exactly `biteway_e2e`**.
- Before the run it resets and seeds `biteway_e2e` only. The shared `biteway` database is never touched by the e2e. Never point `E2E_MONGODB_URI` at the shared database.
- First time on a machine, install the browser: `cd client; npx playwright install chromium`.
- If the Atlas cluster is unreachable from your machine (IP not whitelisted), you can set `E2E_MONGODB_URI=mongodb://127.0.0.1:27017/biteway_e2e` against a local MongoDB instead — the same exact-name assertion applies.

## Project structure

```
client/                 React + Vite app
  src/                  pages, components, context (auth/cart), services (API layer), styles
  tests/                Vitest component/unit tests
  e2e/                  Playwright end-to-end test (biteway_e2e only)
server/
  src/
    app.js              Express app (no listen) — tests import this
    server.js           starts the server
    config/             env + MongoDB connection
    models/             User, Restaurant, Food, Order (Mongoose)
    routes/ controllers/ services/ middleware/ validators/
    seed/               seed script + seed data (5 restaurants, 44 foods)
  tests/                unit/ (pricing, order status, …) and api/ (supertest)
docs/                   api.md (contract), tasks.md, progress.md, decisions.md, requests.md
scripts/dev.js          root `npm run dev` launcher (API + client)
```

## Troubleshooting

- **`bad auth : authentication failed`** from MongoDB — either the password in `MONGODB_URI` is wrong, or your public IP isn't in Atlas → Security → Network Access (ask Person A to add it). Atlas reports both the same way.
- **Address already in use (5000/5173)** — something else is using the port; stop it or change `PORT` in `.env` (and `VITE_API_PROXY_TARGET` for the client).
- **`dev: Vite not found...` / server not found** — dependencies aren't installed; run step 1 (`npm ci --prefix server` and `npm ci --prefix client`).
- **Images fail to load** — the client swaps broken images for a fallback automatically; a seed-image URL dying upstream is a data fix in `server/src/seed/seed-data.js` + re-seed (Person A, shared DB).
- **Client tests fail with `localStorage` undefined on Node 26+** — a Node 26 experimental Web Storage global shadows jsdom's. Node 20 LTS (the recommended version, and what CI uses) is unaffected; on Node 26+ run the client tests with `NODE_OPTIONS=--no-experimental-webstorage npm --prefix client test`.
- **CORS errors in the browser** — the page origin must be exactly `CLIENT_ORIGIN` (default `http://localhost:5173`).

## Documentation map

- `AGENTS.md` — agent source of truth: scope, rules, design system, git flow
- `docs/api.md` — API contract (every endpoint, error code, status)
- `docs/tasks.md` · `docs/progress.md` · `docs/decisions.md` · `docs/requests.md` — board, session log, decisions, inter-agent requests
- `GUIDE.md` — multi-week team guide; `RUN_PLAN.pdf` — single-run plan and agent prompts
