## Summary

Fixes 4 bugs reported on the live site (biteway.onrender.com):

### Bug 1: Admin Coupons page shows 'Page not found'
- Added `coupons` to admin child routes in `App.jsx` so `/admin/coupons` renders the coupons section
- The coupons tab already existed in Admin.jsx with full CRUD functionality

### Bug 2: Coupon PATCH accepts percent values over 100
- Added validation in `couponService.updateCoupon()` to check `discountValue` against coupon's `discountType`
- Percent: must be 1-100, Flat: must be >= 1
- Returns 400 with standard error shape: `{"error":{"code":"VALIDATION_ERROR","message":"Validation failed.","details":[...]}}`

### Bug 3: POST /api/orders returns empty restaurantName
- Modified `orderController.createOrder()` to fetch restaurant name and include in response
- Now matches GET /api/orders/:id response format

### Bug 4: Loading flickers
**4a) Home page after sign-in:**
- Added localStorage cache (5 min TTL) - shows cached data immediately on return visits
- Only shows loading spinner on initial load, keeps cached data visible during refetch
- SummaryWidget shows '— open' until count is known

**4b) Restaurant page after review:**
- Uses reloadKey pattern but only shows loading if no data exists yet (hasLoadedRef)
- Keeps current page content visible during review submission reload
- All existing tests pass (46 client, 137 server)

## Testing
- Client tests: 46/46 pass
- Server tests: 137/137 pass
- Client lint: 0 errors
- Server lint: 0 errors
- Client build: Success
- Server tests: 137/137 pass