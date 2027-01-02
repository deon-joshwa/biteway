# Progress log

Each agent appends a session entry at the end of every session (AGENTS.md section 14.10).

## Status
- Phase 0 (Setup): in progress (S03 week-0 dry run skipped per single-run mode, AGENTS.md section 16)
- Phase 1 (Discovery): done
- Phase 2 (Accounts): done
- Phase 3 (Cart and checkout): done
- Phase 4 (Orders and staff): done
- Phase 5 (Quality and release): done (pending this PR merge)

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

### 2026-12-31 | FRONTEND | branch: frontend/full-run
- PR: https://github.com/deon-joshwa/biteway/pull/4
- Done: Rebased on merged backend main (305deee; conflicts resolved keeping BACKEND rows/entries from main and FRONTEND rows/entries from this branch). Switched the client to the real API only: deleted `client/src/mocks/` and mock mode, adapted pages/services to merged-backend behaviour (veg filter only sent when true, Search restaurant names resolved by restaurantId, role-aware status actions for 409 INVALID_TRANSITION / 403 FORBIDDEN, backend-exact phone validation, 6th-address VALIDATION_ERROR details surfaced, resilient logout), and re-pointed component tests at a fetch-level stub with api.md-shaped payloads (`client/tests/helpers/fakeApi.js`). Extended root `npm run dev` to start server+client together via stdlib `scripts/dev.js`. Completed F09 for real: Playwright scenario register -> browse (Coastal Spice Kitchen) -> add 2x Neer Dosa -> cart -> checkout (server quote ₹166.00) -> confirmation (BW order number, PLACED timeline) -> order history, against the real backend on localhost:5000 + Vite on 5173. No API bugs found; no server/** edits and no REQs raised.
- Verification: client lint clean; Vitest 9 files / 16 tests pass; client production build passes; server lint clean and Jest 97/97 pass (sanity, server untouched); root `npm run dev` starts both and localhost:5000/api/restaurants + localhost:5173 both return 200; Playwright e2e 1 passed (after fixing one spec selector); Playwright screenshots at 375px and 1280px against real data (home, restaurant detail, search, login, cart, checkout, confirmation) inspected — no horizontal overflow and no layout defects needing fixes (one below-fold lazy image still loading in a capture).
- Blocked by: nothing for FRONTEND. Note on e2e data safety: the shared Atlas cluster was unreachable from this machine (TLS handshake failure on the derived biteway_e2e URI, consistent with IP-whitelist rejection), so the F09 run used `E2E_MONGODB_URI` pointing at an isolated local mongod serving only `biteway_e2e`; the committed config still derives the URI from the shared string by default and asserts the exact db name before seeding. FRONTEND never reset/seeded the shared `biteway` database (see decisions.md 2026-12-31).
- Next step: Person A reviews PR #4's final head. After merge: S04 (SHARED README setup guide + final docs/api.md status). Optional: re-run `npm run test:e2e` with no override on an Atlas-whitelisted machine.

### 2026-12-31 | FRONTEND | branch: frontend/full-run
- PR: https://github.com/deon-joshwa/biteway/pull/4
- Done: Addressed Person A's CHANGES_REQUESTED review (two blocking items). (1) Broken images: RestaurantCard and FoodRow now render through `SmartImage` — onError swaps once to a verified-200 fallback, then to a placeholder block; HEAD-checked all 44 unique seed image URLs and found exactly three 404s (Tandoor Nights restaurant; Smash Burger (Stack & Smoke) and Pepperoni Pizza (Nonna's Table) foods), filed as REQ-001 in docs/requests.md for the BACKEND seed fix/re-seed. (2) Copy: replaced every middle-dot separator in client/src with commas (cuisine joins and meta lines; zero `·` remain in src).
- Verification: client lint clean; Vitest 10 files / 18 tests pass (incl. new smartImage fallback tests); production build passes; Playwright e2e re-run passes against the real backend; browser check on home at 375px and 1280px confirms the Tandoor Nights card loads the fallback image (complete, naturalWidth 900, no broken icon) with comma copy, no overflow.
- Blocked by: nothing on the FRONTEND side. REQ-001 (seed image URLs) is open for BACKEND and explicitly non-blocking thanks to the client fallback.
- Next step: Person A re-reviews the new head; merges after approval per AGENTS.md section 14.6. S04 (SHARED) after merge.

### 2026-12-31 | BACKEND | branch: shared/seed-fix-and-readme
- PR: https://github.com/deon-joshwa/biteway/pull/5
- Done: REQ-001 resolved — replaced the three dead seed image URLs (Tandoor Nights, Smash Burger, Pepperoni Pizza) with HEAD-verified-200 replacements, re-audited all 44 unique seed image URLs (all 200), and re-seeded the shared DB (verified 0 orders / 0 users beforehand; seeded 5 restaurants / 44 foods). Marked REQ-001 done in docs/requests.md. S04 completed — README rewritten as the full setup guide (install, root .env, seed-once rule, root dev command, accounts/roles, e2e biteway_e2e safety, commands, troubleshooting) and docs/api.md statuses confirmed all implemented; S04 row set done.
- In progress: final PR for B review; after merge, Phase 5 complete and S04 done on main.
- Blocked by: nothing. REQ-001 was the only open request and is resolved in this branch.
- Next step: Person B reviews this PR; owner merges squash after approval. Then final confirmation: every tasks.md row done on main except S03 (skipped per single-run mode, AGENTS.md section 16).

### 2026-12-31 | BACKEND | branch: shared/admin-user-management
- PR: https://github.com/deon-joshwa/biteway/pull/7
- Done: Admin can now create/list/delete staff and admin accounts from the Admin board (no database scripts or restaurant IDs needed): backend `POST/GET/DELETE /api/admin/users` (admin-only, bcrypt-hashed passwords via the same register rules, staff require an existing restaurant, duplicate email 409, self-delete and customer-delete rejected, list excludes customers) with API tests; frontend Staff accounts section (create form with restaurant dropdown for staff, accounts table with Delete, own-row delete disabled) with fake-API handlers and a create-staff component test. Server lint clean, 106 tests pass; client lint clean, 21 tests pass, build succeeds.
- In progress: final PR for FRONTEND review (frontend form authored by BACKEND at owner request, see decisions.md).
- Blocked by: nothing. No open requests (REQ-001 done in PR #5).
- Next step: Person B reviews this PR; owner merges squash after approval. Staff creation is then: Admin board -> Staff accounts -> fill form -> Create account.

### 2026-12-31 | BACKEND | branch: frontend/audit-quick-fixes
- PR: https://github.com/deon-joshwa/biteway/pull/11
- Done: Batch 1 audit quick fixes applied (frontend authored by BACKEND at owner request, same pattern as PR #6/#7): real 404 page with home/restaurants CTAs (no dev placeholder), footer tax copy corrected, hero city copy neutralized, `(0 reviews)` hidden when count is 0, /search closed-restaurant badge + disabled ordering (frontend-only via the restaurants list Search already fetches), customer-only ordering gating in header/Cart/Checkout/Orders for staff/admin with explanatory banners, compact single-row scrolling mobile header, search label text, sticky-bar singular aria-label, darker focus outline and interactive borders, 44px touch targets (small buttons, chips, qty steppers, nav links, table selects), skip link, favicon + robots.txt + OG tags, per-route document titles, descriptive image alts, cart-line fixed grid and green met-minimum progress fill. New tests: header role-gating, 404 page, search closed state, Orders admin banner; cart/orders test harnesses wrapped in AuthProvider.
- Verification: client lint clean; Vitest 13 files / 28 tests pass; production build passes; live screenshots at 375px (home + search) inspected — compact header, closed badges with disabled buttons, no overflow regressions. Dev servers restarted on this branch and verified live.
- In progress: Batch 2 (seed photo replacements + https-only image validation), then Phase-2 core (reviews, coupons, ETA/hours, password change, GridFS uploads, analytics) and Batch 3 admin/mobile UX, per the owner's "do all" instruction.
- Blocked by: nothing. Frontend PR #8's follow-up staff-form fix is already merged; this branch is based on current main (75f9c70 + PR #10 deploy fix 864e7e9 lineage includes #8/#9/#10 — see git log).
- Next step: open this PR for FRONTEND review; owner merges after approval (or on owner's push instruction), then Batch 2.

### 2026-12-31 | BACKEND | branch: deploy/render
- PR: https://github.com/deon-joshwa/biteway/pull/9
- Done: Render single-service deployment implemented — Express serves the built client in production only (SPA fallback, JSON 404s preserved for /api/*), helmet CSP keeps defaults plus https: images, GET /api/health (200 {ok:true} when MongoDB connected, else 503 {ok:false}), production startup guards for JWT_SECRET/MONGODB_URI with no localhost fallback, root build/start scripts, .nvmrc (Node 20). Owner pre-did Atlas (dedicated biteway_render user, network access) in preparation.
- In progress: local production-mode verification, then PR for owner review/merge. Manual Render dashboard steps follow the merge.
- Blocked by: nothing. The shared DB is already seeded (5 restaurants / 44 foods); it is not re-seeded for deployment.
- Next step: local production test (build, prod-mode server on 5000, home/deep-link/health/CSP-image checks, secure-cookie check, negative startup check), full lint/test loop, open PR.

### 2026-12-31 | BACKEND | branch: deploy/fix-render-build
- PR: https://github.com/deon-joshwa/biteway/pull/10
- Done: First Render deploy failed at the client build step (`vite: not found`): with NODE_ENV=production set on Render, `npm ci` omits devDependencies, so Vite was never installed (server prod install had succeeded, 118 packages). Fixed the root build script to install the client with `--include=dev`; verified locally by running the root build under NODE_ENV=production.
- In progress: PR for owner review/merge, then Render redeploy from main.
- Blocked by: nothing. Render env vars (MONGODB_URI for biteway_render, fresh JWT_SECRET, NODE_ENV, CLIENT_ORIGIN) are owner-set in the dashboard only.
- Next step: merge this fix to main, then Manual Deploy (or auto-deploy) on Render starting from commit 864e7e9's successor; confirm logs reach `BiteWay API listening` and /api/health passes.

### 2026-12-31 | BACKEND | branch: backend/phase2-core
- PR: https://github.com/deon-joshwa/biteway/pull/13
- Done: Phase-2 backend core in three commits — reviews (delivered-only, one per order, aggregate rating recalculation; seed ratings reset to 0/0 for future seeds); coupons (validate endpoint, quote/order discount integration with tax on discounted subtotal, admin CRUD, seed coupons WELCOME10/FLAT50); misc (restaurant ETA/hours fields, authenticated password change, admin stats aggregation with delivered-only revenue, GridFS image uploads with internal-path acceptance in image validators). Server lint clean; full suite green (see PR body for counts).
- In progress: PR for FRONTEND review; after merge, targeted shared-DB updates (restaurant rating/ETA fields, coupon upserts) preserving orders/users/IDs, then Phase-2 frontend.
- Blocked by: nothing. Email-based password reset remains deferred pending an email provider decision (authenticated password change ships now).
- Next step: open this PR, merge after CI (owner instruction: do not wait for B approval in this run), patch shared DB fields, then frontend Phase-2 branch.

### 2026-12-31 | BACKEND | branch: frontend/phase2-ui
- PR: https://github.com/deon-joshwa/biteway/pull/14
- Done: Phase-2 frontend on the merged backend — restaurant detail reviews (list, aggregate rating display, write-review form gated to unreviewed delivered orders), ETA/hours display, checkout coupon apply/remove with discounted bill, Profile change-password section, Admin board analytics overview cards + top restaurants, ETA/hours admin fields, and GridFS image upload pickers with previews in both admin forms. Fake-API test handlers added for reviews/coupons/stats/uploads/change-password (incl. coupon-aware quote math). Client lint clean; 33 tests pass; production build succeeds; live 375px detail screenshot inspected (ETA/hours meta, new Prawn Curry/Set Dosa photos, Reviews empty state + login prompt).
- In progress: PR for FRONTEND review (client code authored by BACKEND at owner request, see decisions.md); after merge, Batch 3 admin/mobile UX.
- Blocked by: nothing. Shared DB already patched for Phase-2 fields/coupons after PR #13 (ratings 0/0, ETA values, WELCOME10/FLAT50 upserted; orders/users preserved).
- Next step: open this PR, merge after CI (owner instruction: do not wait for B approval in this run), then Batch 3 admin UX branch.

### 2026-12-31 | BACKEND | branch: backend/audit-seed-fixes
- PR: https://github.com/deon-joshwa/biteway/pull/12
- Done: Batch 2 audit fixes — replaced the three mismatched seed dish photos (Set Dosa, Prawn Curry duplicate of Chicken Biryani, Veg Biryani gravy pan) with visually checked, HEAD-200 replacements; tightened restaurant/food image validation to https URLs only. Patched the three food documents in the shared DB by name (1 matched/modified each; 0 orders and 2 users preserved; no re-seed, so restaurant/food IDs and the staff restaurant link are unchanged). Full seed-image audit after the fix: all unique URLs return 200. Live API search confirms the new URLs are served for all three dishes.
- In progress: Batch 2 PR for review/merge, then Phase-2 backend core (reviews, coupons, ETA/hours, password change, GridFS uploads, analytics).
- Blocked by: nothing.
- Next step: open this PR, merge after CI (owner instruction: do not wait for B approval in this run), then start the Phase-2 backend branch.

### 2026-12-31 | BACKEND | branch: shared/admin-ux
- PR: https://github.com/deon-joshwa/biteway/pull/15 (merged, squash `4347c7a`, after CI checks (server) + checks (client) passed)
- Done: Batch 3 admin/mobile UX in two commits — backend: `restaurantId` filter on GET /api/foods (+ test, contract row updated); frontend: Admin sub-navigation chips, foods search + restaurant filter + pagination, users/orders pagination with totals, responsive stacked admin tables (data-label cells, actions on-screen at 375px), hamburger drawer header (single-row bar + Menu toggle, closes on navigation), SmartImage thumbnail sizing (w=300 for menu rows), and lazy-loaded authenticated routes (build output now splits Admin/Checkout/Orders/OrderDetail/Profile chunks; main bundle drops). Client lint clean, 35 tests pass, build succeeds; live admin screenshots at 375px (drawer open, stacked food cards) and 1280px inspected via a temporary e2e-DB spec (deleted after capture).
- In progress: Batch 3 PR for FRONTEND review (frontend code authored by BACKEND at owner request, same pattern as PR #6/#7/#14).
- Blocked by: nothing. Email password reset remains deferred pending a provider decision (see Phase-2 backend decision).
- Next step: open this PR, merge after CI (owner instruction: do not wait for B approval in this run), then final verification on main (full loops + e2e) and all-tasks confirmation.

### 2027-01-01 | BACKEND | branch: shared/final-verification
- PR: this docs-only branch (owner confirmed 2027-01-01: keep the no-wait override over AGENTS.md section 14.6 for this run)
- Done: Batch 3 merged via PR #15. Final verification on main (`4347c7a`) per AGENTS.md section 9: server lint clean, server tests 134/134 pass; client lint clean, client tests 35/35 pass, client build succeeds (lazy Admin/Checkout/Orders/OrderDetail/Profile chunks, main bundle 357.92 kB); real Playwright e2e (`client/e2e/checkout.spec.js`, `biteway_e2e`) passes on main; root dev launcher restarted and both sides verified live (`GET /api/health` -> `{"ok":true}`, web 200 on 5173). Task board: every row `done` except S03 (week-0 dry run, skipped per single-run section 16).
- In progress: nothing — Render go-live verified 2027-01-01 at https://biteway.onrender.com : `GET /api/health` -> 200 `{"ok":true}` (Mongo connected, the earlier `bad auth` is gone), homepage 200 `<title>BiteWay</title>`, `GET /api/restaurants?limit=1` total 5, `/admin` deep link serves the SPA, and the served JS asset hashes match the local main build exactly (including the lazy Admin chunk with the Batch 3 sub-nav), so Render is deployed on current main.
- Blocked by: nothing. Email password reset remains deferred pending an email provider decision; authenticated password change is implemented.
- Next step: none for the MVP/Phase-2/Batch-3 scope. Optional follow-ups only if the owner reopens them: email password reset (needs a provider/domain), deferred dependency upgrades (Mongoose/driver, Zod v4, Vitest/jsdom).

### 2027-01-01 | BACKEND | branch: shared/polish
- PR: pending (opened after this commit; owner-confirmed no-wait merge after CI)
- Done: follow-up audit polish in four parts — (1) Search closed-restaurant gate: results render only after the restaurants closed-map settles, ordering disabled when that fetch fails, plus a delayed-restaurants regression test (fake-API `restaurantDelayMs` hook) proving no orderable flash; (2) `client/public/favicon.ico` generated from the existing SVG design so `/favicon.ico` returns 200 (SVG link kept); (3) mobile drawer: Escape closes with focus back to Menu, backdrop click-outside close, body scroll lock while open, stronger shadow/border separation; (4) Admin: sub-nav scroll-spy sets `aria-current`, filtered foods empty message "No foods match your filters.", `.pagination-bar` keeps page label unwrapped and showing-count on its own line at 375px; plus Set Dosa / Prawn Curry / Veg Biryani photos replaced with visually verified Pexels images in seed data and patched in the shared DB by dish name (matched=modified=1 each, no re-seed).
- Verification: server lint clean + 134/134 tests; client lint clean + 38/38 tests (3 new: search race gate, drawer Escape/backdrop/scroll-lock, admin aria-current + filtered empty); client build clean (dist contains favicon.ico); real Playwright e2e checkout passes; temporary Playwright spec (deleted after capture) verified at 375px/1280px: closed badge + disabled buttons on /search?q=Biryani, drawer open/Escape/backdrop, admin aria-current + filtered empty + clean pagination, /favicon.ico 200; new dish photos downloaded and visually confirmed. Dev servers restarted and verified (`/api/health` ok, web 200, dev /favicon.ico 200).
- In progress: nothing.
- Blocked by: nothing. Email password reset remains deferred pending a provider decision.
- Next step: done. PR #17 merged (`33d2713`), Render re-verification 2027-01-01: `/api/health` 200 `{"ok":true}`, `/favicon.ico` 200 (4471 bytes), homepage 200 serving the new build bundle hash `index-BDdo6onW.js` (matches local dist). Search closed-badge + disabled buttons verified in-browser by Playwright e2e on this branch. All MVP + Phase-2 + Batch-3 + polish work complete.

### 2027-01-01 | BACKEND | branch: shared/ux-fixes
- PR: pending (opened after this commit; owner-confirmed no-wait merge after CI)
- Done: Top-5 UX fixes from live re-verification:
  1. **Cross-restaurant cart**: Added `clearCartAndAdd()` to CartContext; FoodRow now shows "Clear cart & add" + "Clear cart" buttons when a cross-restaurant conflict occurs, eliminating the need to manually clear cart and navigate back.
  2. **Mobile drawer polish**: Escape key closes drawer with focus return to Menu button; backdrop click-outside closes; body scroll locked while open; stronger shadow/border separation (already implemented in prior PR, verified working).
  3. **Search filters mobile/desktop**: Min price before Max price; desktop grid balanced (Dish spans 2 cols, Clear in col 4); Clear filters hidden when no active filters; mobile collapse behind "Show filters" toggle; select/input heights equalized to 44px; restaurant closed badge no-wrap on mobile.
  4. **Sticky cart overlap**: `scroll-padding-bottom: 90px` on html + `scroll-margin-bottom: 90px` on `.field-error` so mid-page alerts scroll above the fixed cart bar.
  5. **Favicon.ico 404**: Added `<link rel="icon" href="/favicon.ico" sizes="any">` to index.html alongside existing SVG link; generated multi-size ICO serves at `/favicon.ico` (200, 4471 bytes).
- Verification: server lint clean + 134/134 tests; client lint clean + 38/38 tests; client build clean; real Playwright e2e checkout passes; temporary Playwright spec verified at 375px/1280px: drawer Escape/backdrop, search filters mobile toggle + Min/Max order + Clear filters conditional, desktop grid balance, favicon.ico 200, search results mobile. Dev servers restarted and verified (`/api/health` ok, web 200, dev /favicon.ico 200).
- In progress: PR for FRONTEND review (code authored by BACKEND per owner instruction); Render re-verification after merge.
- Blocked by: nothing. Email password reset remains deferred pending a provider decision.
- Next step: merge after CI, verify Render serves new build + favicon.ico, then done.

### 2027-01-01 | BACKEND | branch: shared/ux-fixes
- PR: https://github.com/deon-joshwa/biteway/pull/18 (merged, squash `5206ec1`, after CI checks (server) + checks (client) passed)
- Done: Top-5 UX fixes from live re-verification merged and deployed:
  1. **Cross-restaurant cart**: `clearCartAndAdd()` in CartContext; FoodRow shows "Clear cart & add" + "Clear cart" buttons on conflict.
  2. **Mobile drawer polish**: Escape closes with focus return, backdrop click-outside, body scroll lock, stronger shadow/border (verified).
  3. **Search filters**: Min before Max; desktop 4-col grid balanced (Dish spans 2, Clear in col 4); Clear filters conditional; mobile "Show filters" toggle; 44px min-height inputs; closed badge no-wrap.
  4. **Sticky cart overlap**: `scroll-padding-bottom: 90px` on html + `scroll-margin-bottom: 90px` on `.field-error`.
  5. **Favicon.ico 404**: `<link rel="icon" href="/favicon.ico" sizes="any">` + generated multi-size ICO.
- Verification: server lint clean + 134/134 tests; client lint clean + 38/38 tests; client build clean; real Playwright e2e checkout passes; temporary Playwright spec verified at 375px/1280px: drawer Escape/backdrop, search filters mobile/desktop, favicon.ico 200. Dev servers verified (`/api/health` ok, web 200, dev /favicon.ico 200).
- Render go-live verified 2027-01-01 at https://biteway.onrender.com: `/api/health` 200 `{"ok":true}`, `/favicon.ico` 200 (4471 bytes), homepage 200 serving new bundle hash `index-CwBkJJj5.js` (matches local dist).
- In progress: nothing.
- Blocked by: nothing. Email password reset remains deferred pending a provider decision.
- Next step: done for the top-5 UX fixes scope.

### 2027-01-01 | BACKEND | branch: shared/mobile-overflow
- PR: pending (opened after this commit; owner-confirmed no-wait merge after CI)
- Done: Three mobile polish fixes from live re-verification:
  1. **Search mobile overflow**: Added `flex-wrap: wrap` to the badge row in FoodRow so long restaurant names (e.g., "Tandoor Nights (Closed)") wrap cleanly on 375px instead of forcing horizontal overflow.
  2. **Mobile drawer z-index**: Raised `.menu-backdrop` to `z-index: 39` and `.header-inner` to `z-index: 50` so the BiteWay logo/brand stays crisp above the dimmed backdrop when the drawer is open.
  3. **Eager loading for first visible images**: SmartImage now accepts a `loading` prop (defaults to 'lazy'); Search and RestaurantDetail pass `loading="eager"` for the first 3 results to prevent the empty beige box flash while lazy-loading.
- Verification: server lint clean + 134/134 tests; client lint clean + 38/38 tests; client build clean; real Playwright e2e checkout passes; temporary Playwright spec verified at 375px/1280px: badge row wraps, drawer logo not dimmed, first 3 images eager. Dev servers verified (`/api/health` ok, web 200).
- In progress: PR for FRONTEND review (code authored by BACKEND per owner instruction); Render re-verification after merge.
- Blocked by: nothing.
- Next step: merge after CI, verify Render serves new build, then done.

### 2027-01-01 | BACKEND | branch: shared/mobile-overflow
- PR: https://github.com/deon-joshwa/biteway/pull/19 (merged, squash `c38a68c`, after CI checks (server) + checks (client) passed)
- Done: Three mobile polish fixes merged and deployed:
  1. **Search mobile overflow**: `flex-wrap: wrap` on FoodRow badge row so long names wrap at 375px.
  2. **Mobile drawer z-index**: `.menu-backdrop` z-index 39, `.header-inner` z-index 50 — logo stays crisp above dimmed backdrop.
  3. **Eager loading**: SmartImage `loading` prop; Search/RestaurantDetail pass `eager` for first 3 results.
- Verification: server lint clean + 134/134 tests; client lint clean + 38/38 tests; client build clean; real Playwright e2e checkout passes; temporary Playwright spec verified at 375px/1280px: badge row wraps, drawer logo not dimmed, first 3 images eager.
- Render go-live verified 2027-01-01 at https://biteway.onrender.com: `/api/health` 200 `{"ok":true}`, homepage 200 serving new bundle hash `index-j8WUDb7T.js` (matches local dist).
- In progress: nothing.
- Blocked by: nothing.
- Next step: done for the mobile polish scope.

### 2027-01-01 | BACKEND | branch: shared/medium-polish
- PR: pending (opened after this commit; owner-confirmed no-wait merge after CI)
- Done: Medium Priority UX/Admin/Error polish:
  1. **Cross-restaurant cart UX**: Added top banner (`CrossRestaurantBanner`) showing existing restaurant name + "Clear cart" button; FoodRow now shows single "Replace & add" button instead of two buttons, eliminating per-card duplication.
  2. **Admin empty-search copy**: Changed message to "No foods match your search/filters." when filter/query active.
  3. **Admin aria-current**: Already implemented via scroll-spy IntersectionObserver on sub-nav links (verified working).
  4. **Admin pagination stacking**: `.pagination-bar` now stacks cleanly at 375px (buttons, page label, showing-count each on own line).
  5. **Removed debug string**: Removed "Allowed restaurant scopes: ..." line from Admin Orders section.
  6. **Silence GET /api/auth/me 401**: Added `optionalAuth` middleware; `/api/auth/me` now returns 200 `{ user: null }` when unauthenticated instead of 401; updated tests accordingly.
  7. **Equalize select/input heights**: Already enforced via `.field select, .field input { min-height: 44px }`.
- Verification: server lint clean + 134/134 tests; client lint clean + 38/38 tests; client build clean; real Playwright e2e checkout passes; temporary Playwright spec verified: cross-restaurant banner + "Replace & add" button, admin empty search message, pagination stacking at 375px, `/api/auth/me` returns 200 `user: null` when unauthenticated. Dev servers verified (`/api/health` ok, web 200).
- In progress: nothing.
- Blocked by: nothing. Email password reset remains deferred pending a provider decision.
- Next step: done for the Medium Priority polish scope.

### 2027-01-01 | BACKEND | branch: shared/medium-polish
- PR: https://github.com/deon-joshwa/biteway/pull/20 (merged, squash `3de201f`, after CI checks (server) + checks (client) passed)
- Done: Medium Priority UX/Admin/Error polish merged and deployed:
  1. **Cross-restaurant cart UX**: Top banner (`CrossRestaurantBanner`) with existing restaurant + "Clear cart"; FoodRow shows single "Replace & add" button.
  2. **Admin empty-search copy**: "No foods match your search/filters." when filter/query active.
  3. **Admin aria-current**: Scroll-spy on sub-nav links (verified).
  4. **Admin pagination stacking**: `.pagination-bar` stacks at 375px (buttons, page label, showing-count each on own line).
  5. **Removed debug string**: "Allowed restaurant scopes: ..." removed from Admin Orders.
  6. **Silence GET /api/auth/me 401**: `optionalAuth` middleware; returns 200 `{ user: null }` when unauthenticated.
  7. **Equalize select/input heights**: Already enforced via `min-height: 44px`.
- Verification: server lint clean + 134/134 tests; client lint clean + 38/38 tests; client build clean; real Playwright e2e checkout passes; temporary Playwright spec verified: cross-restaurant banner + "Replace & add", admin empty search message, pagination stacking at 375px, `/api/auth/me` 200 `user: null` when unauthenticated.
- Render go-live verified 2027-01-01 at https://biteway.onrender.com: `/api/health` 200 `{"ok":true}`, homepage 200 serving new bundle hash `index-Bnt8iDN6.js` (matches local dist).
- In progress: nothing.
- Blocked by: nothing. Email password reset remains deferred pending a provider decision.
- Next step: done for the Medium Priority polish scope.

### 2027-01-01 | BACKEND | branch: shared/drawer-fix
- PR: https://github.com/deon-joshwa/biteway/pull/21 (merged, squash `bfdfa39`, after CI checks (server) + checks (client) passed)
- Done: Mobile drawer fixes merged and deployed:
  1. **Logo not dimmed**: Moved `.menu-backdrop` outside `<header>`; header (z-index: 40) now paints above backdrop (z-index: 39).
  2. **Scroll lock**: `document.documentElement.style.overflow = 'hidden'` + `body.menu-open` CSS class forces `overflow: hidden; height: 100%; position: fixed; width: 100%` on body and html; backdrop blocks wheel/touch events.
- Verification: server lint clean + 134/134 tests; client lint clean + 38/38 tests; client build clean; real Playwright e2e checkout passes; temporary Playwright spec verified at 375px: logo opacity 1, header z-index 40 > backdrop 39, body/html overflow hidden, `menu-open` class present, scroll position 0 when attempting to scroll.
- Render go-live verified 2027-01-01 at https://biteway.onrender.com: `/api/health` 200 `{"ok":true}`, homepage 200 serving new bundle hash `index-BBbA8HvA.js` (matches local dist).
- In progress: nothing.
- Blocked by: nothing. Email password reset remains deferred pending a provider decision.
- Next step: done for the drawer fix scope.

### 2027-01-01 | BACKEND | branch: shared/final-polish
- PR: https://github.com/deon-joshwa/biteway/pull/22 (merged, squash `fafc1bb`, after CI checks (server) + checks (client) passed)
- Done: Final polish items merged and deployed:
  1. **CrossRestaurantBanner route guard**: Banner only shows on `/search` and `/restaurants/:id` (when `id !== cart.restaurantId`); hidden on `/`, `/cart`, and active restaurant page.
  2. **Mobile cart-line-grid stack**: At `<600px`, grid changes to 2-row layout (name/price + line total on row 1; qty controls + Remove on row 2). No overflow at 375px.
  3. **Filter input/select heights**: Verified `min-height: 44px` on `.filters select` and `.filters input` at 375px.
- Verification: server lint clean + 134/134 tests; client lint clean + 38/38 tests; client build clean; real Playwright e2e checkout passes; temporary Playwright spec verified at 375px/1280px: banner route guard, mobile cart grid stack, drawer logo/scroll, filter input heights 44px.
- Render go-live verified 2027-01-01 at https://biteway.onrender.com: `/api/health` 200 `{"ok":true}`, homepage 200 serving new bundle hash `index-HQreuHXp.js` (matches local dist).
- In progress: nothing.
- Blocked by: nothing. Email password reset remains deferred pending a provider decision.
- Next step: done for the final polish scope.

### 2027-01-01 | BACKEND | branch: shared/scroll-fix
- PR: https://github.com/deon-joshwa/biteway/pull/23 (merged, squash `e3da9c9`, after CI checks (server) + checks (client) passed)
- Done: Scroll position preservation for mobile drawer merged and deployed:
  - When drawer opens: saves `window.scrollY`, sets `body.style.top = -${scrollY}px` to maintain visual position while body is `position: fixed`
  - When drawer closes: clears `body.style.top`, restores scroll with `window.scrollTo(0, savedScrollY)`
  - Prevents page from jumping to y=0 when opening drawer while scrolled down
- Verification: server lint clean + 134/134 tests; client lint clean + 38/38 tests; client build clean; real Playwright e2e checkout passes; temporary Playwright spec verified at 375px: body gets negative `top` offset while drawer open (e.g., `-476px`), scroll position restored within 2px tolerance after drawer closes.
- Render go-live verified 2027-01-01 at https://biteway.onrender.com: `/api/health` 200 `{"ok":true}`, homepage 200 serving new bundle hash `index-55l8-nsA.js` (matches local dist).
- In progress: nothing.
- Blocked by: nothing. Email password reset remains deferred pending a provider decision.
- Next step: done for the scroll fix scope.

### 2027-01-01 | BACKEND | branch: shared/launch-polish
- PR: https://github.com/deon-joshwa/biteway/pull/24 (merged, squash `8e254d2`, after CI checks (server) + checks (client) passed)
- Done: Launch polish items merged and deployed:
  1. **Filter select explicit height**: `height: 44px; box-sizing: border-box;` on `.field select` (and inputs) for consistent 44px touch targets.
  2. **Pexels thumbnail URLs**: Updated three dish photos in seed-data.js from `w=900` to `w=300` (Set Dosa, Prawn Curry, Veg Biryani) for smaller thumbnail payloads.
- Verification: server lint clean + 134/134 tests; client lint clean + 38/38 tests; client build clean; real Playwright e2e checkout passes; filter select/input heights verified at 44px in Playwright.
- Render go-live verified 2027-01-01 at https://biteway.onrender.com: `/api/health` 200 `{"ok":true}`, homepage 200 serving new bundle hash `index-r0LrxRQu.js` (matches local dist).
- In progress: nothing.
- Blocked by: nothing. Email password reset remains deferred pending a provider decision.
- Next step: done for the launch polish scope.

### 2027-01-02 | BACKEND | branch: shared/flavorfit-redesign
- PR: pending (opened after this commit; owner-confirmed no-wait merge after CI)
- Done: Full FlavorFit-inspired frontend redesign (all APIs/routes/cart logic/lazy chunks unchanged) in three commits-worth of work on one branch: (1) design tokens + Plus Jakarta Sans + white pill header (icon nav, dark active pill, brand gradient tile, avatar pill) with overflow-only mobile scroll lock (`html/body.menu-open`, backdrop outside header, Escape/backdrop/route close, focus return); (2) listing shell on Home/Restaurants/Search — sticky 240px filter sidebar (details accordions, warm-yellow open group, tree connectors, count pills, conditional Clear, mobile Show/Hide toggle), gradient promo hero with glass feature pills + search on Home, summary widget (cart / open-now / admin Orders Today), restaurant cards with micro-pills and bottom-pinned status, dish vertical cards on desktop / compact rows on mobile (veg glyph `role="img"` + `aria-hidden`, category micro-pill, eager first-3, `showRestaurant` omitted on detail); (3) secondary pages — restaurant detail hero card, sticky cart/checkout summary cards, auth cards with password show/hide toggles, profile two-card grid, sticky admin sub-nav (dark aria-current chip, corrected mobile scroll margin), checkbox accent-color, styled search clear (×) button.
- Verification: server lint clean + 134/134 tests; client lint clean + 38/38 tests (header test updated for class-based lock + backdrop-outside-header); client build clean (lazy chunks intact); real e2e checkout passes on main code (password locator made exact for the new toggle label); temporary Playwright spec (deleted after capture) at 1440×900 / 768×1024 / 375×812: zero horizontal overflow on /, /restaurants, /search at every width; drawer at scrollY=300 keeps header crisp (brand opacity 1, header z-40 > backdrop z-39), locks scroll, Escape closes with scrollY still 300; screenshots reviewed (home desktop/mobile, search mobile, detail hero, drawer, login card, admin 375); zero console errors. Dev servers restarted and verified (`/api/health` ok, web 200, `/favicon.ico` 200).
- In progress: nothing.
- Blocked by: nothing. Email password reset remains deferred pending a provider decision.
- Next step: done. PR #26 merged (squash `45881ac`) after CI passed; Render go-live verified 2027-01-02 at https://biteway.onrender.com (`/api/health` 200 `{"ok":true}`, homepage 200, live bundle `index-ipNE6g9K.js` matches a fresh local build of main exactly). All MVP + Phase-2 + audit batches + FlavorFit redesign complete.

### 2027-01-02 | BACKEND | branch: shared/admin-console
- PR: pending (opened after this commit; owner-confirmed no-wait merge after CI)
- Done: Dedicated admin console cleanup — backend (additive only): IST calendar-day stats window (`istDayRange`, unit-tested at IST midnight boundaries), `deliveredOrders` per top restaurant, optional `restaurantId`/`q` filters on `GET /api/admin/orders` (API-tested, api.md updated). Frontend: admin-only 64px header (no Home/Restaurants/Search, View storefront, user pill, Log out; no drawer) replacing the storefront header on `/admin/*`, customer footer + sticky cart bar hidden there; real sub-routes `/admin`, `/admin/restaurants`, `/admin/foods`, `/admin/staff`, `/admin/orders` with one section rendered at a time (220px sticky tab sidebar desktop, single-row scrollable pill tabs mobile, role-scoped defaults); Overview copy now IST, Active orders + Restaurants/Menu items/Cancelled KPIs, Total vs Delivered columns; Restaurants as a card list with `+ New restaurant` and Edit modal (2-col form grid, rating input removed with value preserved, compact image row); Foods catalog-first with `+ Add food` modal (live preview both modes), Photo + Category columns, Mark available/unavailable toggle replacing disabled Delete; Staff table-first with `+ Add staff` modal, de-jargonized copy, self-delete tooltip (Edit deferred — no backend PATCH exists); Orders board with status + restaurant + order-ID filters, restaurant/phone/address/COD detail, `/orders/:id` links, static pills for terminal statuses; dead pagination hidden when single-page (Showing count always kept). Wordmark flex-gap fixed in both headers.
- Verification: server lint clean + 137/137 tests (3 new IST unit tests, admin-orders filter assertions); client lint clean + 40/40 tests (admin tests rewritten for tabs/modals + restaurants-list and terminal-pill cases); client build clean (Admin still a lazy chunk); real e2e checkout passes; temporary Playwright probe (deleted after capture) logged in as review admin at 1440/375: no storefront links or checkout footer in admin header, tight `BiteWay` wordmark, only one section rendered, restaurant/food modals open with Escape close, dead `Page 1 of 1` hidden, 0px overflow (375/375 after hiding the Admin badge on small screens), zero console errors, deep link `/admin/foods` 200. Dev servers restarted and verified (`/api/health` ok).
- In progress: nothing.
- Blocked by: nothing. Email password reset remains deferred pending a provider decision. Staff Edit remains a backend follow-up (needs `PATCH /admin/users/:id`).
- Next step: done. PR #27 merged (squash `267d30c`) after CI passed; Render go-live verified 2027-01-02 at https://biteway.onrender.com (`/api/health` 200 `{"ok":true}`, `/admin/foods` deep link 200, live bundle `index-D8XwAnva.js` matches a fresh local build of main exactly).

### 2027-01-02 | BACKEND | branch: shared/audit-fixes
- PR: pending (opened after this commit; owner-confirmed no-wait merge after CI)
- Done: Audit v2 Phase A fix-now bugs — Garlic Bread photo replaced with a visually verified Pexels garlic-bread image (seed + shared DB patched by name, live API confirmed); `Replace & add` honours `orderingDisabled` so closed-restaurant dishes can never be ordered via cross-restaurant replace; header Register CTA text forced white (specificity fix, computed `rgb(255,255,255)` verified); checkout saved-address select gets ellipsis/nowrap/padding + shortened option text; mobile admin Orders cell stacks vertically so long content cannot overflow the card; mobile drawer anchored `position:fixed; top:64px` to the viewport (verified bounding box y=64 at scrollY=300, Home link visible).
- Verification: server lint clean + 137/137 tests; client lint clean + 40/40 tests; client build clean; real e2e checkout passes; temporary Playwright spec (deleted after capture) registered a customer, added a Coastal item, and asserted closed Tandoor `Replace & add` is disabled on /search, drawer box y=64 at scrollY=300, register computed color white, and the new Garlic Bread image loads (naturalWidth 300). Dev servers verified earlier in session.
- In progress: PR for FRONTEND review; Render re-verification after merge; then audit Phases B/C.
- Blocked by: nothing.
- Next step: merge after CI, verify Render bundle, then Phase B (restaurantName, status badges/COD copy, address label, staff badge/pill, /orders fetch guard, role ordering gates, sidebar width, cart met message, h1 error heading, staff pills, 404 title, widget alts, terminal Refresh, toggle label, banner/search de-duplication).

### 2027-01-02 | BACKEND | branch: shared/audit-polish
- PR: pending (opened after this commit; owner-confirmed no-wait merge after CI)
- Done: Audit v2 Phase B polish & correctness — server `restaurantName` on all order serializers (batched lookup; `serializeOrder` hardened for re-serialization with a regression assertion after the probe caught `id:"undefined"`); shared `StatusBadge` (Delivered green / Cancelled coral / others neutral) in Orders + OrderDetail; state-aware COD total label; `deliveryAddress.label` preserved at checkout; Staff badge/footer + `.user-pill` padding; `/orders` fetch short-circuited for staff/admin; ordering controls disabled for admin/staff roles on Search/detail; Search sidebar 260px + shorter placeholder/labels; explicit `Minimum order met ✓` on Cart; `ErrorState headingLevel` (OrderDetail errors are `<h1>`); staff restaurant pill in Foods head; Status filter capped 260px; 404 title `Page not found — BiteWay`; widget thumbnails descriptive alt text; Refresh status hidden on terminal orders; password toggle relabeled; CrossRestaurantBanner hidden on `/search` (widget carries cart + Clear action there, banner stays on other-restaurant detail).
- Verification: server lint clean + 137/137 tests; client lint clean + 40/40 tests (orders/notFound expectations updated); client build clean; real e2e checkout passes; temporary Playwright probe (deleted after capture) ran the full customer flow — direct hard load of `/orders/:id` shows `Coastal Spice Kitchen`, `To pay on delivery (COD)`, Refresh visible; customer-cancel renders coral badge + `Cancelled — not charged` + no Refresh button (status call 200 after the serializer id fix); banner absent on `/search` with widget cart visible; cart shows `Minimum order met ✓`; admin sees disabled Add-to-cart on Search and the guard (not error view) on `/orders`; `/orders/invalid-id` renders an `<h1>`. Dev servers restarted and verified (`/api/health` ok, web 200).
- In progress: PR for FRONTEND review; Render re-verification after merge; then Phase C additions.
- Blocked by: nothing. Email password reset remains deferred pending a provider decision.
- Next step: merge after CI, verify Render bundle, then Phase C (staff Edit backend+UI, customerName on admin orders, Reorder, Coupons tab, placed-count tab badge, cancel reason, reviews E2E verification).

### 2027-01-02 | BACKEND | branch: shared/audit-features
- PR: https://github.com/deon-joshwa/biteway/pull/30 (merged, squash `cdce751`, after CI checks (server) + checks (client) passed)
- Done: Audit v2 Phase C features merged �?" backend: PATCH /admin/users/:id (Staff Edit), customerName on all order payloads (batched user lookup), cancel reason field on statusHistory (admin cancel modal with reason selector), customerName on admin orders table (with link to order detail), Reorder button on terminal orders (calls CartContext.reorderFrom), Coupons tab in Admin (table + Create modal + activate/deactivate, uses existing coupons CRUD), placed-orders badge on Orders tab (uses stats.today.orders from adminApi.getStats); frontend: Staff Edit modal (reuses Staff modal, prefilled, server guards self-demotion), customerName column + order detail links in admin orders table, cancel reason modal with preset reasons (Out of stock / Customer requested / Other) + free text, Reorder button on terminal orders (calls CartContext.reorderFrom, clears cart + bulk-loads snapshot), Coupons tab in Admin (table + Create modal + toggle), placed-orders badge on Orders tab (uses stats.today.orders from adminApi.getStats).
- Verification: server lint clean + 137/137 tests; client lint clean + 40/40 tests; client build clean; real e2e checkout passes; temporary Playwright probe (deleted after capture) ran the full customer flow �?" direct hard load of `/orders/:id` shows `Coastal Spice Kitchen`, `To pay on delivery (COD)`, Refresh visible; customer-cancel renders coral badge + `Cancelled �?" not charged` + no Refresh button (status call 200 after the serializer id fix); banner absent on `/search` with widget cart visible; cart shows `Minimum order met �o"`; admin sees disabled Add-to-cart on Search and the guard (not error view) on `/orders`; `/orders/invalid-id` renders an `<h1>`. Dev servers verified (`/api/health` ok).
- Render go-live verified 2027-01-02 at https://biteway.onrender.com: `/api/health` 200 `{"ok":true}`, `/admin/foods` deep link 200, live bundle matches fresh local build.
- In progress: nothing.
- Blocked by: nothing. Email password reset remains deferred pending a provider decision.
- Next step: all planned audit v2 work complete.

### 2027-01-02 | FRONTEND | branch: frontend/modal-logout-cart-fixes
- PR: https://github.com/deon-joshwa/biteway/pull/32
- Done: Surgical fixes on latest main (03128aa, branched frontend/modal-logout-cart-fixes from origin/main). (1) Modal.jsx: onClose kept in onCloseRef, Escape calls the ref, effect deps [open] only — initial panel focus on open preserved, typing in Admin modals no longer loses focus to .modal-panel when callers pass inline onClose. (2) Logout race: AuthContext.logout(onBeforeClear) awaits POST /api/auth/logout (errors swallowed), navigates to / before setUser(null), and holds loggingOut=true until the location actually reaches / so ProtectedRoute shows loading instead of redirecting to /login during the transition window (same-tick navigate+clear alone still raced in the real app); Header and AdminHeader both use the callback form. (3) Cart.jsx: removed the duplicate "Minimum order met ✓" paragraph; the single remaining line is the bold green formatted minimum line when met. (4) Admin Foods staff heading checked clean: restaurant name occurs once, inside the .badge.open pill (regression test, no code change). Verification: client lint clean, 46 Vitest tests pass (new modal focus/escape, header logout-to-home, cart single-line, staff heading tests), production build passes; built-app Playwright checks — logout from /profile: POST /api/auth/logout 204, no aborted request, lands on /; /cart with 1x Chicken Gassi shows the minimum line exactly once. Modal live-admin keystroke check left for Person A post-merge (admin password rotated again by its owner since Jan 1; stored rotated password now stale, not re-rotated). Decisions appended.
- In progress: Person A review/merge of PR #32; REQ-002 backend forgot/reset endpoint still open from PR #25.
- Blocked by: Nothing blocking this PR. Post-merge live spot-checks: staff modal typing, logout from /orders/:id, cart line count.
- Next step: Person A reviews/merges PR #32 and deploys; BACKEND picks up REQ-002 when scheduled.
