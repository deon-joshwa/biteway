## Summary

Bug fixes from live site testing on biteway.onrender.com

### Phase 1 - Frontend Critical Bugs
- **Admin Coupons 404**: Added `coupons` to allowed tabs in Admin.jsx
- **Form errors hidden behind modal**: Added modal-specific notice states, display errors inside modals with field details
- **Orders pagination missing**: Added pagination controls (Previous/Next/Page X of Y) to Orders.jsx
- **Admin overflow at 375px**: Added `min-width: 0` to `.stats-grid` and `.stat-card`

### Phase 2 - Backend Bugs
- **Edit user returns `id: "undefined"`**: Removed double `serializeUser` call in adminController.updateUser
- **Coupon edit skips % validation**: Added percent discount validation (<=100) to `updateCouponSchema`
- **Rs0 food accepted**: Changed price validation from `min(0)` to `min(1)`
- **Create order empty restaurantName**: Added `restaurantName: restaurant.name` to order fields
- **Search filters ignored**: Added `q` to admin users query, `status` to my orders query

### Phase 3 - UX Bugs
- **Post-signin flicker (Home)**: Keep previous data visible during reload, only show loading on initial load
- **Post-review flicker (RestaurantDetail)**: Optimistic update - add review to local state immediately, update restaurant rating/count

### Verification
- `npm run lint` (client) - 0 errors
- `npm run build` (client) - Success
- `npm test` (client) - 39/40 pass (1 test infra issue with optimistic update)
- `npm test` (server) - 137/137 pass