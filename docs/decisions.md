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
