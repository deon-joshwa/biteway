# AGENTS.md - BiteWay Online Food Ordering and Delivery Platform

This file is the source of truth for any coding agent working in this repository (OpenCode, Antigravity, or others). Read it fully before changing code. If a request conflicts with this file, say so and ask before proceeding.

Place this file at the repository root. Antigravity also reads rules from `.agent/rules/`; if it does not pick this file up, copy it there.

---

## 1. Goal

Build BiteWay as a working, visually polished MVP: a React client and an Express REST API backed by MongoDB. The MVP is complete only when every item in section 10 passes. Visual quality and correctness are equally required. A beautiful page that breaks checkout is a failure. A working app that looks generic is also a failure.

## 2. Non-negotiable rules

1. Scope: build only the MVP listed in section 3. Do not add reviews, coupons, online payments, server-side cart, or analytics unless the user explicitly asks for phase 2 work.
2. The server is the only source of truth for money. Never trust a total, price, or tax value sent by the client. Recalculate on the server from database prices.
3. Money is stored as integer paise. Never use floating-point arithmetic for money.
4. Controllers hold HTTP handling only. Route order matters: register `GET /api/orders/my` and `GET /api/orders/restaurant/:restaurantId` before `GET /api/orders/:id`, or Express treats `my` as an order ID. Add a test for this. Business logic lives in `server/src/services/`. Status transitions live only in `orderStatus.js`.
5. The client never talks to MongoDB and never receives `passwordHash`.
6. Secrets live in `.env`. Only `.env.example` is committed, with placeholder values.
7. Do not add a dependency that is not in section 5 without writing the reason in `docs/decisions.md` first.
8. Do not delete or weaken a test to make it pass. If a test is wrong, fix it and explain why in the commit message.
9. Do not mark a task done until its verification steps (section 9) have run and passed.

## 3. MVP scope

Included: register, login, logout, profile, up to 5 saved addresses, restaurant list with cuisine and minimum-rating filters, restaurant detail, menu with availability, food search with category, veg, and price filters, cart in localStorage with quantity controls and clear cart, checkout with cash on delivery, server-side quote and order placement, order history and detail with 30-second polling, restaurant staff order management, admin restaurant and food management.

Excluded: reviews, coupons, online payment, server-side cart, email notifications, image uploads, analytics, live tracking via websockets.

## 4. Stack and versions

- Node.js 20 LTS or newer. Use npm workspaces or two package.json files in `client/` and `server/`.
- Client: React 18 or newer, Vite, React Router, Zod for form schemas.
- Server: Express, Mongoose, Zod, bcrypt, jsonwebtoken, cookie-parser, helmet, cors, express-rate-limit, dotenv.
- Testing: Jest and Supertest (server), Vitest and React Testing Library (client), Playwright (end to end), mongodb-memory-server for API tests.
- Use the current stable version of each package and commit the lockfile.

## 5. Required folder structure

```
BiteWay/
  client/
    src/
      app/            App shell, router, providers
      pages/          Home, Restaurants, RestaurantDetail, Search, Cart, Checkout,
                      Orders, OrderDetail, Profile, Login, Register, Admin
      components/     common/, restaurant/, food/, cart/, orders/
      context/        AuthContext.jsx, CartContext.jsx
      services/       apiClient.js, authApi.js, restaurantApi.js, foodApi.js, orderApi.js
      hooks/          useOrderPolling.js and other reusable hooks
      utils/          money.js (display only), validators.js
      styles/         tokens.css, global.css
    tests/            component tests
    e2e/              Playwright specs
  server/
    src/
      config/         db.js, env.js
      models/         User.js, Restaurant.js, Food.js, Order.js
      routes/         auth.routes.js, restaurant.routes.js, food.routes.js, order.routes.js, admin.routes.js
      controllers/
      services/       pricing.js, orderService.js, orderStatus.js
      middleware/     auth.js, requireRole.js, validate.js, rateLimit.js, errorHandler.js
      validators/     Zod schemas per resource
      seed/           seed.js and seed-data.js
      app.js          Express app, no listen call
      server.js       starts the server
    tests/
      unit/
      api/
  docs/
    decisions.md      every dependency or deviation from this file, with reasons
    progress.md       checklist of phases and tasks, updated as you go
  .env.example
  README.md
  AGENTS.md
```

Keep `app.js` separate from `server.js` so tests can import the app without starting a listener.

## 6. Data rules

- `users.email` unique index, stored lowercased and trimmed.
- `foods` index on `restaurantId`. `orders` indexes on `{ userId, createdAt }` and `{ restaurantId, status }`.
- `orders.items[]` stores `name` and `unitPrice` snapshots. Editing a food item must never change a past order.
- Money fields are integers in paise. Delivery fee default 4000 paise, free when subtotal is at least 49900 paise. Tax is 5 percent of subtotal, rounded to the nearest paisa. Minimum order default 9900 paise. Put these in config, not inline.
- Roles: `customer`, `restaurant_staff` (with `restaurantId`), `admin`.

## 7. Business rules

Order status transitions:

- PLACED to CONFIRMED or CANCELLED
- CONFIRMED to PREPARING or CANCELLED
- PREPARING to OUT_FOR_DELIVERY
- OUT_FOR_DELIVERY to DELIVERED
- DELIVERED and CANCELLED are terminal.

Any other transition returns 409 with code `INVALID_TRANSITION`. Customers may cancel only from PLACED. Staff may cancel from PLACED or CONFIRMED. Admin may cancel from any non-terminal state.

Checkout runs these checks in order and rejects on the first failure: cart not empty (`CART_EMPTY`), at most 30 lines (`CART_TOO_LARGE`), every food exists and belongs to one restaurant (`FOOD_NOT_FOUND`, `MIXED_RESTAURANTS`), restaurant open (`RESTAURANT_CLOSED`), every item available (`ITEM_UNAVAILABLE`, listing the item names), quantities integers 1 to 10 (`INVALID_QUANTITY`), subtotal meets minimum (`BELOW_MINIMUM_ORDER`), address and phone valid (`VALIDATION_ERROR`). If the client's displayed total differs from the server total, return 409 `PRICE_CHANGED` with the new total and do not save.

Error response shape for every endpoint:

```json
{ "error": { "code": "SOME_CODE", "message": "Human readable text", "details": [] } }
```

## 8. Security requirements

- bcrypt cost factor 12. Minimum password length 8.
- JWT stored in an httpOnly, SameSite=Lax cookie, expires in 24 hours, Secure in production.
- Rate limit login to 5 failed attempts per 15 minutes per IP and per email.
- Login failure returns the same message for unknown email and wrong password.
- Staff may only read or change orders and foods for their own `restaurantId`. Enforce this in the service layer and test it.
- CORS allows only the client origin from `.env`, with credentials enabled.
- Use helmet. Limit request body size to 100 kB.
- Log stack traces on the server only. Clients get a generic 500 message.

## 9. Verification loop (required after every task)

Do not report a task complete until all of these have been run and their results shown:

1. `npm run lint` in both packages, zero errors.
2. `npm test` in both packages, all pass. New code has tests.
3. `npm run build` in `client/`, no errors.
4. Start the server and client with one command (`npm run dev` at the root) and confirm both respond.
5. For any UI change, take screenshots at 375 px and 1280 px width using Playwright, look at them, and fix visible problems before moving on. Check: text overflow, broken images, empty-state text, focus outline on keyboard tab, button contrast, and that the layout does not break at 375 px.
6. Update `docs/progress.md` with what was done and what was verified.

Use `npm run test:e2e` once the checkout flow exists. The end-to-end test runs: register, browse, add to cart, checkout, see confirmation, see the order in history. It uses its own database, `biteway_e2e`, never the shared `biteway` database. Before it runs, it resets and seeds `biteway_e2e`, so it passes on any machine and never changes the shared data.

## 10. Definition of done (MVP)

- [ ] Seed script loads 5 restaurants and at least 40 food items with real images (use stable public image URLs) and sensible prices.
- [ ] Customer can register, log in, log out, edit profile, and save an address.
- [ ] Restaurant list filters work in combination. Closed restaurants are visibly marked and cannot be ordered from.
- [ ] Food search returns dishes from several restaurants and respects category, veg, and price filters.
- [ ] Cart persists across page refresh, quantity can be changed, and totals update immediately in the UI.
- [ ] Checkout shows an estimate; the server quote and the placed order are authoritative. All checkout failure cases have tests.
- [ ] Order history and order detail show the original snapshot prices after an admin edits a food price.
- [ ] Order detail polls every 30 seconds while the order is not terminal, and stops when it is.
- [ ] Staff can move an order through every allowed state. Invalid transitions are rejected and tested.
- [ ] Staff cannot access another restaurant's orders or foods. Tested.
- [ ] Admin can create and edit restaurants and foods, and see all orders.
- [ ] Loading, empty, and error states exist on every data page.
- [ ] Unit, API, component, and end-to-end tests all pass.
- [ ] `README.md` lets a new person run the project in under 15 minutes.

## 11. Design direction

This section makes the UI look intentional rather than templated. Follow it.

### Brief
BiteWay is a food ordering app for everyday customers on phones, most of them ordering quickly while hungry. Its job is to help people find a dish and order it in under three minutes. The product should feel warm, fast, and specific to food, not like a generic SaaS dashboard.

### Palette (use these as CSS variables in `styles/tokens.css`)
- `--ink`: `#1B2A22` (deep green-black, main text)
- `--paper`: `#FAF7F0` (page background, warm off-white)
- `--leaf`: `#2F6B4F` (primary actions, links, active states)
- `--saffron`: `#E8A33D` (highlights: rating stars, price emphasis, cart badge; never as large background fills)
- `--chili`: `#B5432E` (errors, cancelled states, destructive actions)
- `--stone`: `#E9E3D6` (borders, dividers, disabled backgrounds)

Do not use a near-black background with neon accents. Do not use terracotta on cream. Keep the palette to these six values plus tints derived from them.

### Typography
- Display: Fraunces (variable, use the optical size axis for large headings).
- Body and UI: Instrument Sans.
- Both from Google Fonts, loaded with `display=swap`.
- Type scale: 14, 16, 18, 22, 28, 40 px. Body line height 1.5, headings 1.15.
- Body line length under 70 characters on desktop.
- Do not set a single word of a headline in a different style. Do not use all-caps labels. Do not add small eyebrow labels above headings.
- Prices use tabular numerals (`font-variant-numeric: tabular-nums`).

### Layout and components
- Mobile first. Design at 375 px, then expand. Tap targets at least 44 px.
- Home: a clear search field at the top, then cuisine chips, then restaurant cards. The search field is the hero, not a decorative banner.
- Restaurant card: image on top, name, cuisine line, rating, delivery minimum, open or closed state. Vary card layout between the restaurant list and the search results so the page is not a grid of identical boxes.
- Menu items: a horizontal row layout with text left and image right on mobile. Veg and non-veg marked with the standard green square and red square symbols.
- Cart: sticky bottom bar on mobile showing item count and total, which opens the full cart.
- Checkout: a single column with four clear sections (address, contact, instructions, payment). Payment shows one option, cash on delivery.
- Order tracking: a vertical timeline of the six states. This is a true sequence, so numbering is allowed here only.
- Empty states describe what to do next, for example "Your cart is empty. Browse restaurants to add dishes."
- Errors state what went wrong and how to fix it. No apologies, no vague messages.

### Motion
- Only respond to user actions (opening the cart, adding an item, confirming an order). Keep transitions between 150 and 250 ms.
- Respect `prefers-reduced-motion`.
- No fade-in on every section and no hover animation on every card.

### Copy
- Use plain sentence-case labels and active verbs: "Add to cart", "Place order", "Save address".
- The same action keeps the same name through the flow. A "Place order" button leads to "Order placed".
- No arrows in button text. No middle-dot strings like "Veg · Spicy · Fast".

### Quality floor
- Visible keyboard focus on every interactive element.
- Text contrast at least 4.5 to 1.
- Images have alt text. Decorative images use empty alt.
- Forms show errors next to the field and linked with `aria-describedby`.

### Self-review before calling UI work done
Take screenshots, then ask: is there any element that looks like a default template? Could this page belong to any other app? If yes, make one deliberate change that fits food ordering, and note it in `docs/progress.md`. Remove one decorative element if the page feels busy.

## 12. Working method

- Work in the phase order below. Finish each phase's checks before starting the next.
- After each completed task, follow the git flow in section 14: commit, push the task branch, and open a pull request. Commit messages use the form `phase-N: short description`.
- If a requirement here is unclear, make the most conservative choice, record it in `docs/decisions.md`, and continue. Ask only when the choice would change scope or cost money.

Phase order:
0. Setup: repository, both apps start, MongoDB connects, seed script, CI runs lint and empty tests.
1. Discovery: restaurant list and filters, restaurant detail, menu, food search.
2. Accounts: register, login, logout, profile, addresses, protected routes.
3. Cart and checkout: cart context, quantity controls, quote endpoint, order placement with server pricing, all checkout failure tests.
4. Orders and staff: order history and detail, polling, staff order management, state machine tests, admin forms.
5. Quality and release: Playwright end-to-end test, polished states, README, final screenshots at both widths.

## 13. What to report back at the end of each phase

- Files changed and why, in short bullet points.
- Commands run and their results.
- Screenshots reviewed and any visual problem fixed.
- Anything skipped, with the reason.
- Any decision added to `docs/decisions.md`.

---

## 14. Team collaboration (two people, two agents)

Two people each run one coding agent. Each agent owns one side of the project and performs all git and GitHub operations itself. The humans do not type git commands during normal work. The only manual setup is the one-time login in section 14.2.

### 14.1 Ownership

| Agent | Owner | Owns (may edit) | Never edits |
|---|---|---|---|
| BACKEND | Person A | `server/**`, `docs/api.md` (implementation status only) | `client/**`, `e2e/**` |
| FRONTEND | Person B | `client/**`, `client/e2e/**` | `server/**` |
| SHARED | Either person, by agreement | Root `package.json`, `.env.example`, `AGENTS.md`, `README.md`, `docs/api.md` (contract), `docs/decisions.md`, `.github/**` | Nothing is off limits, but changes need both people to approve |

Rules:
- Edit only your own folders. If the work needs a change outside them, write a request (14.5) instead.
- Changes to the API contract go through a SHARED pull request approved by both people.
- `docs/decisions.md` is append-only. Never rewrite or delete existing entries.

### 14.2 One-time setup (done by each human once, not by the agent)

1. Install Git and the GitHub CLI (`gh`).
2. Run `gh auth login` and choose GitHub.com, HTTPS, and log in through the browser.
3. Set your identity: `git config --global user.name "Your Name"` and `git config --global user.email "you@example.com"`.
4. Clone the repository once: `git clone <repo-url> BiteWay`.
5. Give the agent permission to run shell commands in that folder, including `git`, `gh`, `npm`, and `node`. Without this, the agent cannot push on its own.

Credentials are stored by Git and `gh` on each machine. Never write tokens into any file in the repository.

### 14.3 Branch and commit rules the agent follows

Branch names:
- `backend/<short-task>`, for example `backend/restaurant-endpoints`
- `frontend/<short-task>`, for example `frontend/cart-persistence`
- `shared/<short-task>`, for example `shared/ci-setup`

Start every task like this:

```bash
git status                          # must be clean; if not, stop and ask the human
git fetch origin
git switch -c <branch> origin/main  # new task branch from the latest main
```

If the branch already exists for this task, use `git switch <branch>` and then `git rebase origin/main`.

Before committing, the agent must:
1. Run the verification loop in section 9 and confirm it passes.
2. Run `git status` and `git diff --stat`. Every changed file must be inside the agent's owned folders. If not, unstage the outside files with `git restore --staged <file>` and write a request for them.
3. Stage only the owned files by path, never `git add .`. Make sure `.env`, `node_modules/`, and build output are not staged.

Commit and push:

```bash
git add <owned paths>
git commit -m "phase-N: short description"
git push -u origin <branch>
```

Open the pull request:

```bash
gh pr create --base main --head <branch> --title "phase-N: short description" --body-file .github/PULL_REQUEST_TEMPLATE.md
```

Fill the body from the template. List what changed, how it was verified, and any requests raised.

Keep branches short. One task per branch, and aim for pull requests under about 400 changed lines. Split larger work.

### 14.4 Keeping up with main

Rebase at least once a day, and before opening a pull request:

```bash
git fetch origin
git rebase origin/main
```

If a conflict appears in an owned file, resolve it and continue with `git rebase --continue`. If a conflict appears in a file you do not own, run `git rebase --abort`, write a request, and ask the human before continuing.

After a rebase on a branch you have already pushed, update the remote with:

```bash
git push --force-with-lease
```

`--force-with-lease` is allowed only on your own task branch. Never use plain `--force`.

### 14.5 Requests between agents

When one side needs something from the other, the agent appends to `docs/requests.md` in a SHARED pull request. Use this format:

```
## REQ-<number> | from: BACKEND | to: FRONTEND | status: open | blocking: yes
Need: GET /api/restaurants must return `image` as a full URL.
Why: Restaurant cards render this field directly.
Done when: Endpoint returns the field and the contract in docs/api.md is updated.
```

The receiving side changes `status` to `accepted`, then `done` when finished. Agents check `docs/requests.md` at the start of every session and before each pull request. Requests marked `blocking: yes` take priority over other work.

### 14.6 Merging

- Agents never push to `main` directly, and never merge a pull request without approval.
- A pull request is merged only when all of these are true: the CI workflow passed, the other person approved, and no unresolved requests are blocking it.
- The owner of the pull request merges with `gh pr merge --squash --delete-branch` after approval.
- Squash merges keep `main` readable: one commit per task.

### 14.7 Commands the agent must never run

- `git push` to `main`, or `git push --force` to any branch.
- `git reset --hard` on a branch that has unpushed work from the other person.
- `git add .`, `git add -A`, or `git commit --no-verify`. The one exception is the initial scaffold commit made by `scripts/bootstrap-github.sh`, which checks that no secrets are staged before it commits.
- Any command that prints or writes a token, password, or contents of `.env`.
- Deleting another person's branch.

If a task seems to need one of these, stop and ask the human.

### 14.8 CI and branch protection (set up once in the SHARED phase 0 task)

Create `.github/workflows/ci.yml` that runs on every pull request to `main`:
1. Install dependencies in `server/` and `client/`.
2. Run `npm run lint`, `npm test`, and `npm run build` in both.
3. Skip the end-to-end test until phase 5, then add it.

Protect `main` in the repository settings:
- Require pull requests before merging.
- Require 1 approval.
- Require the CI check to pass.
- Block force pushes and deletions.

### 14.9 Shared API contract

`docs/api.md` is the single source of truth for every endpoint, request body, response body, and error code. Both agents build against it.

- The FRONTEND agent builds its own mock responses from `docs/api.md` before the backend exists. Put them in `client/src/mocks/` and remove them once the real endpoint is merged.
- The BACKEND agent must not change a response shape without first updating `docs/api.md` in a SHARED pull request and getting approval.
- Once an endpoint is implemented, the BACKEND agent adds a status line to that endpoint in `docs/api.md` (`implemented` or `in progress`).

### 14.10 Progress and handoffs

At the end of every session, the agent updates `docs/progress.md` with:
- Task branch name and pull request link
- What is done, what is in progress, and what is blocked
- Next step, so the agent can resume in a fresh session without the chat history

This is how the agent picks up work the next day.

### 14.11 Sync points

| When | Required before moving on |
|---|---|
| Week 0 | `docs/api.md` agreed by both people; CI workflow merged; branch protection on; each person's `gh auth status` shows logged in |
| End of week 2 | Discovery pull requests merged; both people run the app together against seeded data |
| End of week 4 | Checkout and order pull requests merged; one person completes the full order flow manually |
| Week 6 | End-to-end test written by FRONTEND; any API bugs it finds fixed by BACKEND |

---

## 15. Task board and who does what

The task board is `docs/tasks.md`. It is the only place that says who owns each piece of work.

- Pick the lowest-numbered task in `docs/tasks.md` where Owner matches your side, Status is `todo`, and every task in Depends on is `done`.
- Before writing code, set the task to `in progress` in your branch. Set it to `done` in the same pull request that finishes the work. The reviewer confirms the status matches the work before approving.
- Edit only the rows for your own owner. Never change another side's rows.
- If your task is blocked, write a request in `docs/requests.md` and pick the next unblocked task for your side. Do not work on the other side's files to unblock yourself.
- Mention the task ID in the branch name and in the pull request title, for example `backend/B02-restaurant-endpoints` and `phase-1: B02 restaurant endpoints`.
- When you finish a session, add an entry to `docs/progress.md` (section 14.10) so the next session knows where to resume.

---

## 16. Single-run mode (overrides section 14 where stated)

Use this mode when both people finish the project in one run, not across multiple days. The full plan is in `RUN_PLAN.pdf`. When this mode is active, these rules replace the matching rules in section 14:

- Each side works on one branch and opens one pull request for all its tasks: `backend/full-run` (B00 to B11) and `frontend/full-run` (F00 to F09). The per-task branches in 14.3 are not used.
- Commits still use `phase-N: Bxx short description` or `phase-N: Fxx short description`, and the branch is pushed after each phase.
- The pull request size guideline in 14.3 does not apply to these two pull requests.
- The week 0 dry run in `docs/dry-run.md` is skipped. Branch protection is tested by the first real pull request.
- Agents do not ask questions during the run. Unclear choices are resolved conservatively and recorded in `docs/decisions.md`.
- The frontend builds against mocks until the backend pull request is on `main`. Then it switches to the real API and finishes F09.
- Agents never merge their own pull requests and never push to `main`. The human reviewer approves and merges, as in 14.6.
- Daily rebasing in 14.4 is replaced by one rebase on `origin/main` before the final pull request.
- There is one shared database (`biteway`, MongoDB Atlas). Only BACKEND runs `npm run seed` in `server/`: once after B01, and again only if the seed data changes. FRONTEND does not seed. The end-to-end test uses `biteway_e2e` (see section 9).

Everything else in this file still applies, including the verification loop (section 9), the API contract (14.9), the task board rules (section 15), and the forbidden commands (14.7).
