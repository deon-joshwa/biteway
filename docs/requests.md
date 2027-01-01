# Requests between agents

Append only. Format and rules are in AGENTS.md section 14.5. Change `status` only on your own side's requests.

<!-- Example:
## REQ-001 | from: BACKEND | to: FRONTEND | status: open | blocking: no
Need: ...
Why: ...
Done when: ...
-->

## REQ-001 | from: FRONTEND | to: BACKEND | status: done | blocking: no
Need: Replace three dead seed image URLs in `server/src/seed/seed-data.js` (HEAD-checked 2026-12-31 against all 44 unique seed image URLs; only these three return 404):
- Restaurant **Tandoor Nights**: `https://images.unsplash.com/photo-1466978913421-501180b1ec04?auto=format&fit=crop&w=900&q=80` (404)
- Food **Smash Burger** (Stack & Smoke): `https://images.unsplash.com/photo-1568901346375-23c9450e58cd?auto=format&fit=crop&w=900&q=80` (404)
- Food **Pepperoni Pizza** (Nonna's Table): `https://images.unsplash.com/photo-1513104890138-7c749659a2a7?auto=format&fit=crop&w=900&q=80` (404)
Why: Broken images in the seeded catalogue (AGENTS.md section 9.5). FRONTEND has made RestaurantCard/FoodRow resilient (onError fallback + placeholder), so this does not block PR #4; the seed data itself still needs working URLs so the real photos show.
Done when: The three URLs above are replaced with HTTP-200 image URLs in seed-data.js, the shared DB is re-seeded (seed-data change per AGENTS.md section 16), and this REQ is marked done.
Resolution (2026-12-31, BACKEND): Replaced with verified-200 URLs — Tandoor Nights `photo-1514933651103-005eec06c04b`, Smash Burger `photo-1550547660-d9450f859349`, Pepperoni Pizza `photo-1565299624946-b28f40a0ae38`. Re-ran the HEAD-check over all 44 unique seed image URLs: all return 200. Shared DB re-seeded from the fixed seed data (5 restaurants, 44 foods; 0 orders and 0 users existed beforehand, checked before re-seeding).

## REQ-002 | from: FRONTEND | to: BACKEND | status: open | blocking: no
Need: `POST /api/auth/forgot-password` accepting `{ email }` and returning a generic 200 (`If an account exists...`) whether or not the account exists, plus the reset completion path it links to (hashed, expiring token; password min 8 and different-from-current rules like change-password). The frontend page/route/service already ship in this PR and always show the generic confirmation.
Why: Login page now links "Forgot password?" but there is no backend reset endpoint (only authenticated change-password), so locked-out customers can only be rescued manually by an admin today. Email delivery has no provider configured yet — the delivery channel (and its env config) is part of this request.
Done when: The endpoint exists with rate limiting consistent with login, tokens are stored hashed with expiry and single-use semantics, reset completion validates via the new token, no account-existence or token details leak in responses, and API tests cover unknown-email generic response + full reset round-trip.
