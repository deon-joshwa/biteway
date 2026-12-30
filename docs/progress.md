# Progress log

Each agent appends a session entry at the end of every session (AGENTS.md section 14.10).

## Status
- Phase 0 (Setup): in progress
- Phase 1 (Discovery): in progress
- Phase 2 (Accounts): in progress
- Phase 3 (Cart and checkout): in progress
- Phase 4 (Orders and staff): not started
- Phase 5 (Quality and release): not started

## Session log
<!--
### YYYY-MM-DD | BACKEND | branch: backend/<task>
- PR: <link>
- Done:
- In progress:
- Blocked by:
- Next step:
-->

### 2026-12-29 | BACKEND | branch: shared/S02-bootstrap
- PR: https://github.com/deon-joshwa/biteway/pull/1
- Done: S02 bootstrap run; private repo deon-joshwa/biteway created and scaffold pushed (2da9dcb); partner milind25m-web invited with write access (pending acceptance); git identity and gh workflow scope confirmed; MongoDB Atlas authenticated ping ok from local .env.
- In progress: Phase 0 setup (S01, S02 done pending this PR merge).
- Blocked by: Person B must accept the repository invitation before reviewing this PR. Repo switched to public and branch protection applied 2026-12-29 (see docs/decisions.md); CI on this PR cannot pass until B00/F00 add package lockfiles, enforce_admins false allows owner merge after approval.
- Next step: Person B accepts invite, clones, reviews and approves this PR; owner merges squash and deletes branch. Then B00 on backend/full-run (single-run mode, S03 dry run skipped per AGENTS.md section 16).

### 2026-12-30 | BACKEND | branch: backend/full-run
- PR: pending (single backend/full-run PR opened at the end of the run)
- Done: B00 Express skeleton (lint/test/server-start verified); B01 models + seed (shared Atlas DB seeded once: 5 restaurants, 44 foods); B02 restaurant list/detail/menu endpoints; B03 food search endpoint. Server lint clean, all tests pass, live server queries against the seeded DB return 5 restaurants / 44 foods.
- In progress: Phase 2 Accounts (B04 next). Frontend F00-F03 run in parallel on frontend/full-run.
- Blocked by: nothing on the backend side.
- Next step: B04 user model + register/login/logout/me with bcrypt/JWT cookie and login rate limiting.

### 2026-12-30 | BACKEND | branch: backend/full-run
- PR: pending (single backend/full-run PR opened at the end of the run)
- Done: B04 accounts (bcrypt cost 12, httpOnly SameSite=Lax JWT cookie 24h, generic login failure, 5-failed-attempts-per-15-min rate limit per IP+email, profile update); B05 saved addresses max 5. Server lint clean, 42 tests pass, live server checks pass (seeded restaurants served, /me 401 unauthenticated).
- In progress: Phase 3 Cart and checkout (B06 next). Frontend F04 depends on these endpoints via the api.md contract/mocks.
- Blocked by: nothing on the backend side. Note: gh token scopes are gist/read:org/repo (no workflow) — only affects pushing .github/workflows/** changes.
- Next step: B06 pricing service and POST /api/orders/quote with unit tests.

### 2026-12-30 | BACKEND | branch: backend/full-run
- PR: pending (single backend/full-run PR opened at the end of the run)
- Done: B06 integer-paise pricing service (free-delivery threshold, integer tax rounding) + POST /api/orders/quote with all ordered cart checks; B07 POST /api/orders with address/phone validation in step order, PRICE_CHANGED (details.newTotal, nothing saved), snapshot items and unique order numbers. Seed script now also clears Orders. Server lint clean, 57 tests pass, live server starts against Atlas (quote correctly 401 unauthenticated).
- In progress: Phase 4 Orders and staff (B08 next).
- Blocked by: nothing on the backend side.
- Next step: B08 order history/detail with ownership checks, then B09 status state machine and staff board.

### 2026-12-30 | BACKEND | branch: backend/full-run
- PR: pending (single backend/full-run PR opened at the end of the run)
- Done: B08 order history/detail (owner/staff-own/admin access, route order /my and /restaurant before /:id, snapshot prices after food edits); B09 orderStatus state machine (every allowed transition tested, invalid = 409, role-insufficient = 403) + staff order list; B10 admin restaurant/food management with staff scoping, food soft delete, admin order list with status/date filters. Server lint clean, 90 tests pass.
- In progress: Phase 5 hardening (B11), then the final verification loop and the single backend PR.
- Blocked by: nothing. F09 (frontend e2e) runs after this backend PR merges; any API bugs it finds are handled via docs/requests.md (B11 follow-up).
- Next step: B11 security hardening checks (helmet/CORS/body limit already in app.js — add regression tests), final full verification, open backend PR.

### 2026-12-30 | BACKEND | branch: backend/full-run
- PR: https://github.com/deon-joshwa/biteway/pull/3
- Done: B11 hardening regression tests (helmet headers, CORS allow/deny origin with credentials, 100kb body limit -> 413 PAYLOAD_TOO_LARGE, malformed JSON -> 400, generic 500 without leaking internals). Final verification: server lint clean; 97 tests pass (unit + API); live server against the seeded shared Atlas DB serves restaurants (5), menus and food search, and correctly 401s unauthenticated order access. No endpoint remains `planned` in docs/api.md. Seed data unchanged since the single B01 seed run, so seed was not re-run.
- In progress: backend/full-run complete pending PR review. Project Phase 5 continues with F09 (after this PR merges) and S04 (shared, after F09).
- Blocked by: nothing. F09-dependent API bugfixes, if any, follow via docs/requests.md after F09 (see decisions.md B11 entry).
- Next step: Person B reviews this backend PR; owner merges squash after approval. Then FRONTEND rebases frontend/full-run, switches mocks to the real API, and runs F09 against biteway_e2e.

### 2026-12-30 | FRONTEND | branch: frontend/full-run
- PR: https://github.com/deon-joshwa/biteway/pull/4
- Done: F00 Vite/React skeleton (router shell, section 11 tokens/global styles + Google Fonts, Vitest, ESLint, /api proxy, client lockfile); F01 Home + Restaurants list; F02 restaurant detail/menu; F03 food search filters; F04 AuthContext, login/register, protected routes, profile + addresses; F05 CartContext (localStorage), cart page, mobile sticky bar; F06 checkout (quote/place, all api.md error codes incl. PRICE_CHANGED, COD confirmation via order detail); F07 orders history/detail, timeline, 30s polling stopping on terminal states; F08 admin/staff board (restaurant/food CRUD, own-restaurant staff scope, valid-transitions-only status moves). One commit per task (phase-N: Fxx), pushed after each phase. Client verification: lint zero errors, Vitest 9 files/16 tests pass, production build passes, dev server HTTP 200, Playwright screenshots at 375px and 1280px inspected for all pages with no horizontal overflow (fixes applied: broken image URLs, mobile cart overflow). Assumptions recorded per task in docs/decisions.md.
- In progress: F09 waiting on the backend merge (see Blocked by). Mocks remain the default (VITE_USE_MOCKS=true) until then.
- Blocked by: BACKEND PR #3 (backend/full-run, B00-B11) is still open and not merged to main (no server/ on main when checked 2026-12-30), so F09 Playwright e2e against biteway_e2e cannot run yet; F09 stays todo in docs/tasks.md. FRONTEND did not seed the shared biteway database at any point.
- Next step: Person A reviews PR #4. After BACKEND PR #3 merges: rebase frontend/full-run on origin/main, flip VITE_USE_MOCKS=false, remove client/src/mocks, switch fully to the real API, then do F09 — Playwright e2e (register, browse, add to cart, checkout, confirmation, history) resetting/seeding only biteway_e2e, never the shared biteway DB — and run the full verification loop before Person B merges.
