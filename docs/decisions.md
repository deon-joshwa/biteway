# Decisions log

Append only. Record every dependency outside AGENTS.md section 5, every deviation from the spec, and every assumption that changes behaviour. Format:

## YYYY-MM-DD | <BACKEND or FRONTEND or SHARED> | <short title>
- Decision:
- Reason:
- Affects:

## 2026-12-29 | SHARED | Keep biteway private without branch protection
- Decision: Keep the repository private on the free GitHub plan with no branch protection rule on main. Agents follow the no-push-to-main and squash-merge rules by discipline.
- Reason: Branch protection API returned 403 (upgrade to GitHub Pro or make the repository public). Owner chose to stay private instead of making the repo public.
- Affects: S02 (protection part waived), AGENTS.md section 14.8. Revisit if the plan is upgraded or the repo goes public.

## 2026-12-29 | SHARED | Switch biteway to public and enable branch protection
- Decision: Supersedes the previous entry. Make the repository public and apply branch protection on main: PR + 1 approval required, status checks checks (server) and checks (client) required and branch must be up to date, force pushes and deletions blocked, enforce_admins false.
- Reason: Owner reversed the keep-private choice so protection is available on the free plan (private repos returned 403). Verified before switching that no secrets are tracked (.env never committed; .env.example holds placeholders only).
- Affects: S02 now fully complete including protection; AGENTS.md section 14.8 active. PR approval required before merge; owner bypass (enforce_admins false) covers PR #1 whose CI cannot pass until B00/F00 add package lockfiles.

## 2026-12-30 | BACKEND | Server skeleton choices (B00)
- Decision: Server uses CommonJS with Jest/Supertest. ESLint + @eslint/js added as devDependencies only, to implement the section 9 lint loop. Root `npm run dev` starts only the server until F00 creates the client (root package.json is SHARED; FRONTEND extends it then). S03 week-0 dry run is skipped (single-run mode, AGENTS.md section 16), so B00 proceeds on S02.
- Reason: CommonJS keeps Jest, Supertest and mongodb-memory-server setup simple on Node 20+. BACKEND must not edit client/** (section 14.1), so the client half of root dev cannot be created in B00.
- Affects: B00; root package.json dev script; CI client job stays red until F00 lands client/package.json.

## 2026-12-30 | BACKEND | Address limit error code (B05)
- Decision: Adding a 6th saved address returns 400 VALIDATION_ERROR with a details entry stating the maximum of 5 saved addresses.
- Reason: docs/api.md caps addresses at 5 but defines no dedicated error code; 400 VALIDATION_ERROR is the closest mapped code in the contract's error table.
- Affects: B05 POST /api/auth/me/addresses; FRONTEND should branch on the error code only for the documented codes and treat this as a validation message.

## 2026-12-30 | BACKEND | Order status transition actor rules (B08-B09)
- Decision: PATCH /api/orders/:id/status accepts any authenticated user; the service layer then checks ownership/restaurant scope (403 FORBIDDEN), then graph validity (409 INVALID_TRANSITION), then actor permission for that graph-valid transition (403 FORBIDDEN). Actor matrix: customer cancels own PLACED only; staff moves forward and cancels from PLACED/CONFIRMED; admin moves forward and cancels from any non-terminal state. DELIVERED and CANCELLED are terminal for everyone.
- Reason: AGENTS.md section 7 grants customers a PLACED cancel and admins cancel from any non-terminal state, while the api.md endpoint row lists staff/admin as the primary actors; the service-layer split keeps invalid-state (409) distinct from role-insufficient (403) outcomes.
- Affects: B09 PATCH status; FRONTEND staff board and customer cancel button should rely on status + role, expecting 403 for role-insufficient transitions and 409 for impossible ones.

## 2026-12-30 | BACKEND | B11 hardening scope in the single run
- Decision: B11 hardening (helmet, CORS from env, 100kb body limit, generic 500s) is implemented and regression-tested in this backend run. The F09-dependent part (fixing API bugs found by the frontend Playwright test) cannot run yet: F09 executes only after this backend PR merges. Those fixes will be handled post-merge via docs/requests.md on a follow-up backend branch if F09 exposes any.
- Reason: Single-run order in RUN_PLAN.pdf puts F09 after the backend merge; AGENTS.md section 16 keeps the backend deadline to B11 in this run.
- Affects: B11 (marked done for hardening in this PR; F09 bugfix loop remains open until F09 runs, tracked via docs/requests.md if needed).

## 2026-12-30 | FRONTEND | Mock mode is the default until BACKEND merges
- Decision: The client defaults to mock services (`VITE_USE_MOCKS=true` in client/.env.example) because the BACKEND pull request is not yet on main. Pages call the service layer only; flipping the env flag after the backend merge switches to the real `/api` (keeping the Vite proxy), then mocks are removed in F09.
- Reason: AGENTS.md section 16 single-run mode: FRONTEND builds against mocks until BACKEND is on main; the backend PR had not merged when frontend/full-run started, so F09 stays gated on that merge.
- Affects: F01-F08 (all pages use services, never mocks directly); F09 switch-over.

## 2026-12-30 | FRONTEND | Mock catalogue shape and demo images
- Decision: Mock data mirrors docs/api.md object shapes exactly (5 restaurants, 40 foods, integer paise) and uses Unsplash food photo URLs as `image` values, so pages render identically against mocks and the real API.
- Reason: The FRONTEND builds against mocks until B02/B03 merge (AGENTS.md section 14.9); identical shapes make the F09 switch a flag flip, not a rewrite.
- Affects: F01-F03 pages and components; removed with mocks in F09.

## 2026-12-30 | FRONTEND | Menu filters go through the restaurant menu endpoint
- Decision: RestaurantDetail loads categories from one unfiltered menu call, then refetches through `GET /api/restaurants/:id/menu` with `category`/`veg` query params (docs/api.md) whenever filters change. Closed restaurants still show the menu with ordering disabled.
- Reason: Keeps the client honest to the B02 contract while F02 ships the add-to-cart button as a placeholder (real cart is F05).
- Affects: F02 page; FoodRow gains real cart wiring in F05.

## 2026-12-30 | FRONTEND | Screenshot verification uses Playwright device emulation
- Decision: Phase screenshots are taken with Playwright at 375px and 1280px viewports (plus a scrollWidth overflow check). Edge headless `--window-size=375` was rejected for this: its minimum window width crops the page and falsely suggested horizontal overflow that Playwright emulation shows does not exist.
- Reason: AGENTS.md section 9 requires Playwright screenshots at 375px and 1280px; correct mobile emulation matters more than the tool used to discover the artefact. Five mock image URLs that returned 404 were replaced with verified-working Unsplash IDs found in the same review.
- Affects: Verification loop for F01-F08; F09 Playwright e2e setup.

## 2026-12-30 | FRONTEND | Mock auth persists demo session in localStorage
- Decision: Mock register/login/profile/address state persists in localStorage (registered users, demo-user overrides, session email) behind the same authApi signatures as the real cookie endpoints; demo accounts (customer/staff/admin) are shown on the mock login page. Login failure uses one identical message for unknown email and wrong password, per docs/api.md.
- Reason: F04 needs refresh-stable profile/address behaviour against mocks until B04/B05 merge, without changing any page code at the F09 switch-over.
- Affects: F04 pages/context; real API replaces exactly these service functions in F09, mock storage is removed.

## 2026-12-30 | FRONTEND | Cart stores food snapshots and enforces one restaurant
- Decision: CartContext persists `{foodId, name, price, image, isVeg, restaurantId, restaurantName, quantity}` snapshots in localStorage (max quantity 10 per line, matching docs/api.md). Adding a food from a second restaurant is rejected in the UI with a clear-the-cart message; minimum-order and free-delivery progress use the restaurant fetched at cart page load.
- Reason: Snapshot lines let the cart render offline/from mocks identically to the real API, and the one-restaurant rule fails fast in the UI while the server still re-validates every check at quote/place time (AGENTS.md section 2.2).
- Affects: F05 FoodRow wiring, Cart page; F06 checkout re-quotes from food IDs only, never trusting snapshot prices.

## 2026-12-30 | FRONTEND | Checkout confirms inline and re-quotes on PRICE_CHANGED
- Decision: Successful placement shows an inline "Order placed" confirmation at /checkout (order number + cash total) and clears the cart; F07's order-detail page becomes the tracking destination. On PRICE_CHANGED the page shows the new total from error details, refreshes the quote, and only places the order after the user confirms the new total. New delivery addresses at checkout are not auto-saved (saved addresses are managed in Profile).
- Reason: docs/api.md places the PRICE_CHANGED check last and saves nothing on mismatch; the UI must mirror that. B07 is not merged yet, so mock quote/place implements the documented check order and paise pricing exactly (delivery 4000, free at 49900+, tax 5% rounded, restaurant minimum).
- Affects: F06 Checkout page and mock orders; F07 replaces the inline confirmation link target with order detail navigation.

## 2026-12-30 | FRONTEND | Order detail is the confirmation page; polling stops on terminal states
- Decision: Checkout navigates to /orders/:id with a placed flag, and OrderDetail doubles as the confirmation page. useOrderPolling refetches every 30 seconds only while the order is non-terminal and clears its interval permanently on DELIVERED/CANCELLED (interval is injectable for tests). Customers see a cancel action only from PLACED; staff/admin use the same PATCH status endpoint.
- Reason: docs/api.md requires order detail polling every 30 seconds while non-terminal and stopping on terminal states; one detail page avoids a throwaway confirmation screen.
- Affects: F07 Orders/OrderDetail, hooks/useOrderPolling, Checkout navigation; F08 board reuses the same status endpoint.

## 2026-12-30 | FRONTEND | Admin edits are session-only in mock mode; staff scope is own restaurant
- Decision: In mock mode, restaurant/food admin edits mutate the in-memory mock catalogue for the current browser session (reload resets them); orders placed in the same browser persist in localStorage and appear on the board. The Admin page gates by role: customers see a forbidden panel, restaurant_staff only sees/edits their own restaurant, its foods, and its orders, and only admins create restaurants or use the all-orders endpoint. Status changes offer only server-valid next states (src/utils/orderStatus.js mirrors docs/api.md; admin may cancel any non-terminal order).
- Reason: Matches docs/api.md admin endpoints and AGENTS.md section 8 staff scoping until B09/B10 merge; the real API enforces the same rules server-side at switch-over.
- Affects: F08 Admin page, restaurantApi/foodApi/orderApi admin functions, mockApi admin section.

## 2026-12-31 | FRONTEND | Root dev starts server+client via a stdlib launcher
- Decision: Root `npm run dev` now runs `node scripts/dev.js`, a dependency-free Node launcher that spawns the API (`node --watch server/src/server.js`, matching server's own dev script) and Vite (`client/node_modules/vite/bin/vite.js --port 5173 --strictPort`) together, forwarding signals and stopping both when either exits. This supersedes the B00 decision's server-only root dev script.
- Reason: AGENTS.md section 9 requires one command to start server and client. A stdlib launcher avoids adding a `concurrently`-style dependency outside AGENTS.md section 5 and works identically on Windows/POSIX (npm shell scripts do not).
- Affects: Root `package.json`, new `scripts/dev.js`; requires `npm install` in both `server/` and `client/` first (launcher prints that if Vite is missing).

## 2026-12-31 | FRONTEND | Real-API switch-over adaptations (F09)
- Decision: Mock mode is removed (`client/src/mocks/` deleted, no `VITE_USE_MOCKS`); the four service modules call the real `/api` only. Behavioural adaptations to the merged backend: (1) the `veg` filter is only sent when true, because the API treats `veg=false` as a non-veg-only filter (Search and RestaurantDetail previously sent boolean false); (2) Search resolves restaurant names from `GET /api/restaurants` by `restaurantId`, since real foods carry no `restaurantName`; (3) status actions follow the backend actor matrix — graph-invalid transitions surface 409 `INVALID_TRANSITION`, role-insufficient ones 403 `FORBIDDEN` — via role-aware `allowedNextStatuses` (staff cancel only from PLACED/CONFIRMED, admin from any non-terminal state, customer cancel only own PLACED); (4) phone validation matches the backend exactly (`^[6-9]\d{9}$`) so register/profile/checkout cannot submit numbers the API will reject; (5) Profile surfaces server `details` strings, so a 6th saved address shows the API's 400 `VALIDATION_ERROR` detail instead of a generic message; (6) logout always clears local sign-in state even if the session cookie has already expired (the API requires a live cookie to log out). Component tests now stub `fetch` at the HTTP boundary (`client/tests/helpers/fakeApi.js`, api.md-shaped payloads); the runtime client contains no mocks.
- Reason: docs/api.md is the contract and the merged backend implements it as decided in the 2026-12-30 BACKEND decisions; the mock layer had encoded slightly different assumptions (veg=false meaning "no filter", staff cancel from any state, loose phone format) that only the real API exposed.
- Affects: `client/src/services/*`, Search/RestaurantDetail/Admin/OrderDetail/Profile pages, `utils/orderStatus.js`, `utils/validators.js`, `utils/apiError.js`, `context/AuthContext.jsx`, all client component tests.

## 2026-12-31 | FRONTEND | F09 e2e database: local biteway_e2e when Atlas is unreachable
- Decision: The committed Playwright config derives the e2e URI from the shared `MONGODB_URI` (repo-root `.env`) by replacing the database name, asserts it is exactly `biteway_e2e`, and seeds it via the server seed script (environment override) before starting the backend with that URI. On this machine (2026-12-31) the shared Atlas cluster was unreachable — two ping attempts to the derived `biteway_e2e` URI failed at the TLS handshake (consistent with IP-whitelist rejection) — so this F09 run set `E2E_MONGODB_URI=mongodb://127.0.0.1:27018/biteway_e2e` against an isolated local mongod serving only that database. The shared `biteway` database was never reset or seeded by FRONTEND.
- Reason: AGENTS.md section 9/16 require the e2e to run against its own `biteway_e2e` database, reset and seeded before the run; the safety invariant (exact db name, never the shared DB) holds in both paths, while the Atlas path depends on the test machine's IP being whitelisted.
- Affects: `client/playwright.config.js`, `client/e2e/env.js`, `client/e2e/global-setup.js`; Person A can re-run `npm run test:e2e` with no override on an Atlas-whitelisted machine.

## 2026-12-31 | FRONTEND | Broken images degrade via SmartImage fallback; copy separators use commas
- Decision: Restaurant-card and food-row images now render through `SmartImage` (`client/src/components/common/SmartImage.jsx`): on error the image swaps once to a verified-200 fallback URL (`client/src/utils/images.js`), and if that also fails it renders a plain stone placeholder block sized by the existing card/row CSS instead of a broken-image icon. All middle-dot copy separators in `client/src` (cuisine joins and meta-line separators in RestaurantCard, RestaurantDetail, StickyCartBar, Orders, OrderDetail, Profile) are replaced with commas, per AGENTS.md section 11's copy rule.
- Reason: Person A's PR #4 review found Tandoor Nights' seed image 404s (broken icon on home) and `join(' · ')` copy. A HEAD-check of all 44 unique seed image URLs found exactly three 404s (Tandoor Nights restaurant; Smash Burger and Pepperoni Pizza foods) — filed as REQ-001 in docs/requests.md for the BACKEND seed fix; the client fallback covers any dead URL meanwhile, including admin-entered ones.
- Affects: `RestaurantCard`, `FoodRow`, new `SmartImage` + `utils/images.js`, `global.css` placeholder rules, the six copy files above, `tests/smartImage.test.jsx`.

## 2026-12-31 | BACKEND | REQ-001 seed image URLs replaced and shared DB re-seeded
- Decision: Replace the three dead seed image URLs from REQ-001 — Tandoor Nights restaurant `photo-1466978913421-501180b1ec04` -> `photo-1514933651103-005eec06c04b`, Smash Burger `photo-1568901346375-23c9450e58cd` -> `photo-1550547660-d9450f859349`, Pepperoni Pizza `photo-1513104890138-7c749659a2a7` -> `photo-1565299624946-b28f40a0ae38` — and re-run the seed against the shared database.
- Reason: HEAD-check of all 44 unique seed image URLs found exactly these three returning 404 (all others 200); each replacement was HEAD-verified 200 and is distinct from images already used in the catalogue. The shared DB held 0 orders and 0 users when checked before re-seeding (5 restaurants / 44 foods), so the documented seed-data-change re-seed (AGENTS.md section 16) was non-destructive.
- Affects: `server/src/seed/seed-data.js`, shared `biteway` database contents, REQ-001 in docs/requests.md (marked done). FRONTEND SmartImage fallback remains as defence for admin-entered URLs.

## 2026-12-31 | SHARED | S04 README complete; Node 20 LTS is the canonical dev version
- Decision: S04 is completed by the rewritten README (quick start in under 15 minutes: install both packages, root `.env`, seed once, root `npm run dev`, register-to-order flow, commands, e2e database-safety rules, troubleshooting). Node 20 LTS is documented as the recommended local version (CI runs Node 20); Node 26+ also works for the server, and for client tests it needs `NODE_OPTIONS=--no-experimental-webstorage` because Node 26's experimental Web Storage global shadows jsdom's localStorage (found during PR #4 review; CI on Node 20 is unaffected).
- Reason: A new person must be able to run the whole project from the README alone (AGENTS.md section 10), including the shared-database and biteway_e2e safety rules that only exist across AGENTS.md/RUN_PLAN/decisions today.
- Affects: `README.md`, S04 row in docs/tasks.md. No code or contract changes; docs/api.md statuses were already all `implemented`.

## 2026-12-31 | SHARED | Admin-managed staff accounts from the Admin board
- Decision: Add admin-only user management: `POST/GET/DELETE /api/admin/users` (create staff linked to one restaurant, or another admin; list staff/admin accounts; delete staff/admin accounts) plus a "Staff accounts" section on the Admin board with a restaurant dropdown. Deleting your own account is rejected, and customer accounts cannot be deleted or listed through this endpoint. Public registration is unchanged (always creates customers); passwords are bcrypt-hashed server-side and never returned.
- Reason: The MVP had no way to create staff/admin logins except direct database scripts (owner found this too hard); staff provisioning is a maintainer task, so it belongs behind the existing admin role on the Admin board. This extends the MVP scope at the project owner's explicit request (2026-12-31); the frontend form was authored by the BACKEND agent at that request and reviewed by FRONTEND as area owner (same pattern as PR #6).
- Affects: `server/src/{validators/adminValidators,services/userAdminService,controllers/adminController,routes/admin.routes}.js`, `docs/api.md` (new Admin users endpoints), `client/src/services/adminApi.js`, Admin board staff section, client/server tests.

## 2026-12-31 | SHARED | Single-service Render deployment (deploy/render)
- Decision: Deploy as one Render Web Service from the repo root — build `npm run build`, start `npm start`, health check `GET /api/health`. Express serves the built client (`client/dist`) only when `NODE_ENV=production` and the dist exists, with SPA fallback for non-API GETs (API 404s stay JSON). Helmet keeps its default CSP plus `img-src https:` so catalogue photos load. Production startup fails fast naming a missing `JWT_SECRET` or `MONGODB_URI` (no localhost fallback in production). Root `.nvmrc` pins Node 20 to match CI. The `deploy/render` branch and `deploy:` commit naming override AGENTS.md section 14.3 for this work, per the owner's deploy specification.
- Reason: One service needs no CORS origin juggling or separate client hosting; production-only static serving leaves the Vite dev flow and Jest (`NODE_ENV=test`) behaviour exactly unchanged; the health endpoint gives Render a database-aware probe without leaking internals.
- Affects: `server/src/{app,config/env,server}.js`, root `package.json`, `.nvmrc`, `.env.example` production comment, `docs/api.md` health endpoint, Render dashboard settings (manual, owner-provided values only).

## 2026-12-31 | SHARED | Root build installs client devDependencies in production
- Decision: The root `build` script installs the client with `npm ci --include=dev` (`npm ci --prefix client --include=dev`). The server install stays production-only.
- Reason: Render sets `NODE_ENV=production` for both build and runtime, and npm ci under NODE_ENV=production omits devDependencies — including Vite, which the client build needs (`vite: not found` in the first Render deploy log, after the server install had already succeeded with production deps only). Locally the same script worked because dev shells do not set NODE_ENV=production. `--include=dev` on the client install makes the build hermetic in both environments; the server image stays production-only.
- Affects: root `package.json` build script; Render Build Command remains `npm run build`.

## 2026-12-31 | SHARED | Phase-2 backend defaults (reviews, coupons, ETA/hours, password change, uploads, analytics)
- Decision: Reviews require a customer-owned DELIVERED order, one per order (`orderId` unique), and recompute the restaurant aggregate rating (1 decimal) and reviewCount; seeded manual ratings are reset to 0/0 in seed data (live DB updated by targeted patch after the frontend display ships, preserving IDs/orders/users). Coupons are global unless `restaurantId` is set; restaurant minimum and coupon minimum are checked on the pre-discount subtotal, tax is charged on the discounted subtotal, and the free-delivery threshold uses the discounted subtotal; percent coupons may carry `maxDiscountPaise`, discounts never exceed the subtotal. ETA/hours (`etaMinutes`, `opensAt`, `closesAt` HH:MM) are display fields only — the manual `isOpen` flag stays the ordering authority and overnight ranges are not supported. Password change requires the current password (wrong current -> 401 INVALID_CREDENTIALS; new must differ); JWTs are stateless so existing sessions are not revoked, and email-based reset stays deferred pending an email provider decision. Image uploads are stored in MongoDB GridFS (no new vendor credentials; survives Render restarts), JPEG/PNG/WebP up to 2MB, served publicly at `/api/uploads/:id`; restaurant/food image fields accept https URLs or those internal paths. Admin stats count revenue on DELIVERED orders only, with `today` on the UTC calendar day.
- Reason: Owner-approved Phase-2 scope expansion (2026-12-31, "do all"); these defaults keep the Phase-2 features consistent with the existing server-authoritative pricing, RBAC, and single-service deployment.
- Affects: `Review`/`Coupon` models, pricing + coupon/review/stats/upload services, restaurant ETA fields, docs/api.md Phase-2 endpoints, seed data (coupons, zeroed ratings, ETA display values applied at seed time).

## 2026-12-31 | SHARED | Phase-2 frontend surfaces (reviews, coupons, ETA, uploads, analytics, password change)
- Decision: Restaurant detail shows aggregate rating only when reviews exist ("No reviews yet" otherwise) plus ETA/hours meta; the write-review form appears only for customers with an unreviewed DELIVERED order at that restaurant (order picker, 1-5 rating, optional comment) and posts to the Phase-2 reviews API. Checkout applies coupons via the validate endpoint first, then includes `couponCode` on quote/place so server totals stay authoritative (PRICE_CHANGED flow unchanged). Admin restaurant/food forms gain ETA/hours fields and file-picker image uploads (GridFS via `/api/uploads/images`, with the URL text field kept as fallback and a live preview); the Admin board gains an Overview stats section (today + all-time delivered revenue, average order value, placed-now count, top restaurants). Profile gains a self-service change-password section (current password verified server-side; local mismatch/length checks first). Frontend authored by the BACKEND agent at the owner's explicit "do all" instruction and reviewed by FRONTEND as area owner (same pattern as PR #6/#7).
- Reason: Owner-approved Phase-2 expansion (2026-12-31); eligibility and discount rules are enforced server-side (PR #13), the UI only mirrors them for guidance.
- Affects: `RestaurantDetail`, `Checkout`, `Profile`, `Admin` pages, `reviewApi`/`couponApi`/`uploadApi` services, `authApi.changePassword`, `adminApi.getStats`, fake-API test handlers, component tests (33 client tests).

## 2026-12-31 | SHARED | Admin pagination/filtering, responsive admin tables, hamburger header, lazy routes
- Decision: Admin Foods/Users/Orders tables get real pagination (existing page/limit/total APIs, shown as Previous/Next with totals) instead of silent limit=50 truncation; Foods gains text search and a restaurant filter backed by a new `restaurantId` query param on `GET /api/foods`. The single long Admin page gets a chip sub-navigation (Overview/Restaurant/Foods/Staff accounts/Orders anchor links with scroll margin) rather than sub-routes. Below 760px admin tables render as stacked labelled cards (`data-label` cells) so Edit/Delete actions stay on-screen. The mobile header collapses to one row (brand + Menu toggle) with a drawer containing both navs, closing on navigation. Menu-row thumbnails request Unsplash `w=300` via SmartImage's `size="thumb"` mode (cards/full images unchanged). Authenticated routes (Profile/Checkout/Orders/OrderDetail/Admin) are lazy-loaded with a Suspense loading fallback, splitting them out of the initial bundle.
- Reason: The 2026-12-31 audit measured material 44/50 foods already (silent truncation risk), 187px wrapped mobile headers, and clipped admin tables on mobile; anchor navigation plus API pagination fixes the scalability/UX problems without a routing redesign, and lazy routes keep anonymous shoppers' initial bundle lean.
- Affects: `GET /api/foods?restaurantId`, Admin board (subnav, foods search/filter/pagination, users/orders pagination, table data-labels), Header drawer, SmartImage thumbnails, App lazy routes, global.css responsive rules.

## 2026-12-31 | BACKEND | Seed photo replacements patch the live DB by dish (no re-seed)
- Decision: Replace three mismatched seed photos in `server/src/seed/seed-data.js` — Set Dosa (pancakes with maple syrup) -> `photo-1589301760014-d929f3979dbc` (steamed rice cakes on banana leaf), Prawn Curry (duplicated Chicken Biryani photo) -> `photo-1565680018434-b513d5e5fd47` (bowl of cooked prawns), Veg Biryani (dark gravy pan, no rice) -> `photo-1589302168068-964664d93dc0` (biryani platter with raita). All replacements were downloaded and visually checked plus HEAD-verified 200; a full re-audit of the seed file's unique image URLs shows none non-200 afterwards. Apply the same three image updates to the shared DB by dish name (`updateOne({name})`) instead of re-seeding, preserving restaurant/food IDs and the staff account's restaurant link; tighten restaurant/food `image` validation to https URLs only.
- Reason: The 2026-12-31 live audit found the mismatches (AGENTS.md section 9.5 broken/mismatched images). A full re-seed deletes and recreates restaurants/foods (new IDs), which would break the existing staff user's `restaurantId` link created after PR #5; targeted updates change only the three image fields. HTTPS-only validation prevents javascript:/http image URLs from being stored via the admin forms (the Phase-2 upload endpoint will later also allow its own `/api/uploads/...` paths).
- Affects: `server/src/seed/seed-data.js`, shared `biteway` foods (Set Dosa, Prawn Curry, Veg Biryani), `server/src/validators/catalogValidators.js` image rules; orders (0) and users (2) verified preserved after patching.
