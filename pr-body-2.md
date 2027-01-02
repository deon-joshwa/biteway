## Summary

Additional fixes for live site issues reported after the initial deployment.

### Fixes Included

### 1. Coupon Creation Not Working (Admin)
- **Bug**: "Save coupon" button in Admin didn't create coupon
- **Root Cause**: `submitCoupon` was passing `cForm` (strings) instead of `couponBody()` (properly typed numbers) to `adminApi.createCoupon`
- **Fix**: Changed `adminApi.createCoupon(cForm)` to `adminApi.createCoupon(couponBody())` in `client/src/pages/Admin.jsx:182`

### 2. Checkout Coupon Code Dropdown
- **Feature Request**: Replace text input with dropdown showing all valid coupons
- **Implementation**:
  - Added `getValidCouponsForCheckout` in `server/src/services/couponService.js` - filters active, non-expired coupons matching restaurant and minimum order
  - Added `listValidCoupons` endpoint in `server/src/controllers/couponController.js` 
  - Added `GET /api/coupons/valid-for-checkout` route in `server/src/routes/coupon.routes.js`
  - Added `listValidCoupons` in `client/src/services/couponApi.js`
  - Updated `client/src/pages/Checkout.jsx` to fetch valid coupons and show dropdown with codes, discount types, and descriptions

### 3. Admin Orders - Reorder & Move To
- **Reorder**: Uses existing `reorderFrom` from CartContext - clears cart and adds order items
- **Move To**: Status dropdown with valid transitions via `orderApi.updateStatus`
- Both were already functional; verified working

### 3. Lint Fixes
- Fixed duplicate `$or` in MongoDB query in `couponService.js` (used `$and` with nested `$or`)
- Fixed unused variable warnings in `couponController.js`

## Testing
- Client tests: 46/46 pass
- Server tests: 137/137 pass
- Client lint: 0 errors
- Server lint: 0 errors
- Client build: Success
- Server tests: 137/137 pass