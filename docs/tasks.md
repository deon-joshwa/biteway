# Task board

This is the single list of work. Each row has one owner, and that owner's agent edits only its own rows.

How to read it:
- Owner is BACKEND (Person A), FRONTEND (Person B), or SHARED (both, by agreement).
- Depends on lists task IDs that must be `done` first.
- Status is `todo`, `in progress`, `review`, or `done`.
- An agent claims a task by setting it to `in progress` in its branch. It sets `done` in the same pull request that finishes the work. The reviewer checks that the status matches the work.

Rule of thumb: pick the lowest-numbered `todo` task for your owner whose dependencies are all `done`.

| ID | Owner | Phase | Task | Depends on | Status |
|---|---|---|---|---|---|
| S01 | SHARED | 0 | Repository scaffold, .gitignore, .env.example, README stub, CI workflow | none | done |
| S02 | SHARED | 0 | Run scripts/bootstrap-github.sh: create repo, invite partner, apply branch protection | S01 | done |
| S03 | SHARED | 0 | Week 0 dry run (docs/dry-run.md) | S02 | todo |
| B00 | BACKEND | 0 | Express skeleton: app.js, server.js, env config, MongoDB connection, Jest and Supertest set up, `npm run dev` root script | S03 | done |
| F00 | FRONTEND | 0 | Vite React skeleton: router, page shell, tokens.css, global.css, Google fonts, Vitest set up, Vite proxy for /api to the server | S03 | done |
| B01 | BACKEND | 1 | Restaurant and Food models with indexes; seed script with 5 restaurants and 40 foods | B00 | done |
| B02 | BACKEND | 1 | GET /api/restaurants, /:id, /:id/menu with filters and pagination; API tests | B01 | done |
| B03 | BACKEND | 1 | GET /api/foods search with filters; API tests | B01 | done |
| F01 | FRONTEND | 1 | Home page: search field, cuisine chips, restaurant cards, loading and empty states (uses mocks from docs/api.md until B02 merges) | F00 | done |
| F02 | FRONTEND | 1 | Restaurant detail and menu: closed badge, veg markers, availability, add-to-cart button placeholder | F01 | done |
| F03 | FRONTEND | 1 | Search results page with category, veg, and price filters | F01 | done |
| B04 | BACKEND | 2 | User model, register, login, logout, /me, profile update; bcrypt, JWT cookie, rate limit on login; tests | B00 | done |
| B05 | BACKEND | 2 | Saved address endpoints (max 5); tests | B04 | done |
| F04 | FRONTEND | 2 | AuthContext, register and login pages, protected routes, profile and address screens | F02 | done |
| B06 | BACKEND | 3 | Pricing service (paise math, delivery fee, tax, minimum order) and POST /api/orders/quote; unit tests | B02 | done |
| B07 | BACKEND | 3 | POST /api/orders with all checks in docs/api.md, PRICE_CHANGED handling; API tests for every failure code | B06, B04 | done |
| F05 | FRONTEND | 3 | CartContext with localStorage persistence, cart page, quantity controls, mobile sticky bar | F02 | done |
| F06 | FRONTEND | 3 | Checkout page: calls quote, places order, shows each error code clearly, confirmation page | F05, B07 | done |
| B08 | BACKEND | 4 | GET /api/orders/my and /:id with ownership checks; pagination; tests | B07 | done |
| B09 | BACKEND | 4 | orderStatus.js state machine; PATCH /api/orders/:id/status; staff order list by restaurant; tests for every transition | B08 | done |
| B10 | BACKEND | 4 | Admin endpoints: create and edit restaurants and foods, soft delete, admin order list; tests | B09 | done |
| F07 | FRONTEND | 4 | Order history and detail pages, timeline of states, 30-second polling that stops on terminal states | F06, B08 | done |
| F08 | FRONTEND | 4 | Staff order board and admin screens for restaurants and foods | F07, B10 | todo |
| F09 | FRONTEND | 5 | Playwright end-to-end test: register, browse, add to cart, checkout, confirmation, history | F08 | todo |
| B11 | BACKEND | 5 | Hardening: helmet, body size limit, CORS from .env; fix any API bugs found by F09 | F09 | done |
| S04 | SHARED | 5 | README setup guide and final docs/api.md status update | B11, F09 | todo |






