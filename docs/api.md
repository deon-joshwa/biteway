# BiteWay API Contract

Source of truth for every endpoint. Both the BACKEND and FRONTEND agents build against this file. Changes require a SHARED pull request approved by both people (see AGENTS.md section 14.9).

Base path: `/api`. All request and response bodies are JSON.
Authentication: JWT in an httpOnly cookie named `token`. Send it automatically with `credentials: "include"` from the client.

Status column: `planned`, `in progress`, or `implemented`. The BACKEND agent updates it.

## Conventions

### Money
All amounts are integers in paise (1 INR = 100 paise). Example: `4000` means INR 40.00. Clients format values for display only.

### Error shape
Every error response uses this shape, with the matching HTTP status:

```json
{
  "error": {
    "code": "ITEM_UNAVAILABLE",
    "message": "Some items are no longer available.",
    "details": ["Paneer Tikka", "Garlic Naan"]
  }
}
```

| HTTP | Used for |
|---|---|
| 400 | Malformed request, failed validation (`VALIDATION_ERROR`) |
| 401 | Not logged in (`UNAUTHENTICATED`) |
| 403 | Logged in, but role or ownership not allowed (`FORBIDDEN`) |
| 404 | Resource not found (`NOT_FOUND`, `FOOD_NOT_FOUND`) |
| 409 | Conflict with current state (`INVALID_TRANSITION`, `PRICE_CHANGED`, `RESTAURANT_CLOSED`, `ITEM_UNAVAILABLE`, `MIXED_RESTAURANTS`, `BELOW_MINIMUM_ORDER`, `CART_EMPTY`, `CART_TOO_LARGE`, `INVALID_QUANTITY`) |
| 429 | Too many login attempts (`RATE_LIMITED`) |
| 500 | Unexpected server error (`INTERNAL_ERROR`, generic message only) |

Note: `CART_EMPTY`, `CART_TOO_LARGE`, and `INVALID_QUANTITY` return 400 when caught by validation and 409 when caught by pricing. Use the code, not the status, to branch in the client.

### Pagination
List endpoints that can grow accept `page` (default 1) and `limit` (default 20, max 50). Responses include:

```json
{ "data": [], "page": 1, "limit": 20, "total": 0 }
```

### Shared object shapes

Restaurant:
```json
{
  "id": "665f1a2b3c4d5e6f7a8b9c01",
  "name": "Coastal Spice Kitchen",
  "description": "Coastal Karnataka home cooking",
  "cuisine": ["South Indian", "Seafood"],
  "address": "Hampankatta, Mangaluru",
  "image": "https://example.com/images/coastal-spice.jpg",
  "rating": 4.4,
  "reviewCount": 0,
  "isOpen": true,
  "minOrder": 9900,
  "etaMinutes": 35,
  "opensAt": "07:00",
  "closesAt": "22:30"
}
```

Food:
```json
{
  "id": "665f1a2b3c4d5e6f7a8b9d01",
  "restaurantId": "665f1a2b3c4d5e6f7a8b9c01",
  "name": "Neer Dosa",
  "description": "Thin rice crepes with coconut chutney",
  "category": "Breakfast",
  "price": 6000,
  "image": "https://example.com/images/neer-dosa.jpg",
  "isVeg": true,
  "isAvailable": true
}
```

User (never includes passwordHash):
```json
{
  "id": "665f1a2b3c4d5e6f7a8b9e01",
  "name": "Asha Rao",
  "email": "asha@example.com",
  "phone": "9876543210",
  "role": "customer",
  "restaurantId": null,
  "addresses": [
    { "id": "665f1a2b3c4d5e6f7a8ba001", "label": "Home", "line": "12 Lalbagh Road", "city": "Mangaluru", "pincode": "575003" }
  ]
}
```

Order:
```json
{
  "id": "665f1a2b3c4d5e6f7a8bb001",
  "orderNumber": "BW-240101-0001",
  "userId": "665f1a2b3c4d5e6f7a8b9e01",
  "restaurantId": "665f1a2b3c4d5e6f7a8b9c01",
  "items": [
    { "foodId": "665f1a2b3c4d5e6f7a8b9d01", "name": "Neer Dosa", "unitPrice": 6000, "quantity": 2, "lineTotal": 12000 }
  ],
  "deliveryAddress": { "line": "12 Lalbagh Road", "city": "Mangaluru", "pincode": "575003" },
  "contactPhone": "9876543210",
  "instructions": "Ring the bell twice",
  "paymentMethod": "COD",
  "subtotal": 12000,
  "deliveryFee": 0,
  "tax": 600,
  "discount": 0,
  "total": 12600,
  "status": "PLACED",
  "statusHistory": [{ "status": "PLACED", "at": "2025-01-01T10:00:00.000Z", "by": "665f1a2b3c4d5e6f7a8b9e01" }],
  "createdAt": "2025-01-01T10:00:00.000Z"
}
```

## Health

| Method | Endpoint | Access | Request | Response | Status |
|---|---|---|---|---|---|
| GET | `/api/health` | Public | none | 200 `{ ok: true }` when MongoDB is connected, otherwise 503 `{ ok: false }` | implemented |

## Auth

| Method | Endpoint | Access | Request | Response | Status |
|---|---|---|---|---|---|
| POST | `/api/auth/register` | Public | `{ name, email, password, phone }` | 201 `{ user }` and sets cookie | implemented |
| POST | `/api/auth/login` | Public, rate limited | `{ email, password }` | 200 `{ user }` and sets cookie | implemented |
| POST | `/api/auth/logout` | Customer | none | 204 and clears cookie | implemented |
| GET | `/api/auth/me` | Customer | none | 200 `{ user }` | implemented |
| PATCH | `/api/auth/me` | Customer | `{ name?, phone? }` | 200 `{ user }` | implemented |
| POST | `/api/auth/me/addresses` | Customer | `{ label, line, city, pincode }` | 201 `{ user }` (max 5 addresses) | implemented |
| DELETE | `/api/auth/me/addresses/:addressId` | Customer | none | 200 `{ user }` | implemented |
| POST | `/api/auth/change-password` | Customer (any signed-in role) | `{ currentPassword, newPassword }` | 200 `{ user }`; wrong current password → 401 `INVALID_CREDENTIALS`, new password must differ | implemented |

Password rules: minimum 8 characters. Register rejects a duplicate email with 409 `EMAIL_TAKEN`. Login failure returns 401 `INVALID_CREDENTIALS` for both unknown email and wrong password.

## Restaurants

| Method | Endpoint | Access | Query or body | Response | Status |
|---|---|---|---|---|---|
| GET | `/api/restaurants` | Public | `cuisine`, `minRating`, `q`, `page`, `limit` | 200 paginated restaurants | implemented |
| GET | `/api/restaurants/:id` | Public | none | 200 `{ restaurant }` | implemented |
| GET | `/api/restaurants/:id/menu` | Public | `category`, `veg` (true or false), `maxPrice` (paise) | 200 `{ data: foods }` | implemented |
| POST | `/api/restaurants` | Admin | Restaurant fields | 201 `{ restaurant }` | implemented |
| PATCH | `/api/restaurants/:id` | Admin, or Staff for own restaurant | Any restaurant fields including `isOpen` | 200 `{ restaurant }` | implemented |

Closed restaurants (`isOpen: false`) still appear in lists and menus. The client shows them as closed and disables ordering.

## Foods

| Method | Endpoint | Access | Query or body | Response | Status |
|---|---|---|---|---|---|
| GET | `/api/foods` | Public | `restaurantId`, `q`, `category`, `veg`, `minPrice`, `maxPrice`, `page`, `limit` | 200 paginated foods | implemented |
| POST | `/api/foods` | Admin, or Staff for own restaurant | `{ restaurantId, name, description, category, price, image, isVeg, isAvailable? }` | 201 `{ food }` | implemented |
| PATCH | `/api/foods/:id` | Admin, or Staff for own restaurant | Any food fields, including `isAvailable` | 200 `{ food }` | implemented |
| DELETE | `/api/foods/:id` | Admin, or Staff for own restaurant | none | 200 `{ food }` with `isAvailable: false` | implemented |

Delete is a soft delete: the item is set unavailable and kept so past orders still resolve.

## Reviews

| Method | Endpoint | Access | Request | Response | Status |
|---|---|---|---|---|---|
| POST | `/api/reviews` | Customer (own DELIVERED order only, one review per order) | `{ restaurantId, orderId, rating (1-5 integer), comment? }` | 201 `{ review }`; recomputes the restaurant's aggregate `rating`/`reviewCount` | implemented |
| GET | `/api/restaurants/:id/reviews` | Public | `page`, `limit` | 200 paginated reviews, newest first, with reviewer name | implemented |

## Coupons

Discounts are validated and applied server-side only. A coupon is global unless `restaurantId` is set; `minimumOrderPaise` is checked against the pre-discount subtotal, tax is calculated on the discounted subtotal, and the free-delivery threshold uses the discounted subtotal. Quote/order requests may include `couponCode`; placed orders store `discount` and `couponCode`. Failures: 404 `COUPON_NOT_FOUND`, 409 `COUPON_INACTIVE` / `COUPON_EXPIRED` / `COUPON_NOT_APPLICABLE` / `COUPON_MIN_NOT_MET`.

| Method | Endpoint | Access | Request | Response | Status |
|---|---|---|---|---|---|
| POST | `/api/coupons/validate` | Customer | `{ code, restaurantId, items }` | 200 `{ coupon, discount, subtotal, total }` | implemented |
| POST | `/api/admin/coupons` | Admin | `{ code, description?, discountType ('percent'|'flat'), discountValue, maxDiscountPaise?, minimumOrderPaise?, expiresAt?, isActive?, restaurantId? }` | 201 `{ coupon }` | implemented |
| GET | `/api/admin/coupons` | Admin | `isActive`, `page`, `limit` | 200 paginated coupons | implemented |
| PATCH | `/api/admin/coupons/:id` | Admin | Any coupon fields | 200 `{ coupon }` | implemented |
| DELETE | `/api/admin/coupons/:id` | Admin | none | 200 `{ coupon }` (deleted snapshot) | implemented |

## Admin users

Account management for staff/admin logins (admin only; public registration always creates customers). Staff accounts are linked to exactly one restaurant.

| Method | Endpoint | Access | Request | Response | Status |
|---|---|---|---|---|---|
| POST | `/api/admin/users` | Admin | `{ name, email, password, phone, role? ('restaurant_staff' default, or 'admin'), restaurantId (required for staff) }` | 201 `{ user }` | implemented |
| GET | `/api/admin/users` | Admin | `role`, `page`, `limit` | 200 paginated staff/admin users (customers excluded unless `role` filtering later changes this) | implemented |
| DELETE | `/api/admin/users/:id` | Admin | none | 200 `{ user }` (deleted account snapshot; cannot delete your own account or a customer via this endpoint) | implemented |

## Admin stats & image uploads

| Method | Endpoint | Access | Request | Response | Status |
|---|---|---|---|---|---|
| GET | `/api/admin/stats` | Admin | `from`, `to` (optional ISO dates; default all time) | 200 `{ range, totals { orders, revenuePaise, avgOrderValuePaise }, today { orders, revenuePaise }, byStatus, topRestaurants[] }` — revenue counts DELIVERED orders only, `today` is the current UTC day | implemented |
| POST | `/api/uploads/images` | Admin, Staff | multipart `image` (JPEG/PNG/WebP, max 2MB) | 201 `{ image: { id, url, contentType, size } }`, stored in GridFS | implemented |
| GET | `/api/uploads/:id` | Public | none | 200 image bytes with its content type; 404 `NOT_FOUND` if missing | implemented |

Restaurant/food `image` fields accept either an `https:` URL or an `/api/uploads/<id>` path returned above. `etaMinutes` (5–180) and `opensAt`/`closesAt` (`HH:MM` 24h) are display fields on restaurants; the manual `isOpen` flag remains the ordering authority.

## Orders

Route order matters in Express. Register these before `GET /api/orders/:id`, or `my` and `restaurant` will be read as order IDs: `GET /api/orders/my`, then `GET /api/orders/restaurant/:restaurantId`, then `GET /api/orders/:id`.

| Method | Endpoint | Access | Request | Response | Status |
|---|---|---|---|---|---|
| POST | `/api/orders/quote` | Customer | `{ restaurantId, items: [{ foodId, quantity }] }` | 200 `{ subtotal, deliveryFee, tax, discount, total, lines: [...] }`, no save | implemented |
| POST | `/api/orders` | Customer | `{ restaurantId, items, deliveryAddress, contactPhone, instructions?, expectedTotal }` | 201 `{ order }` | implemented |
| GET | `/api/orders/my` | Customer | `page`, `limit` | 200 paginated orders, newest first | implemented |
| GET | `/api/orders/:id` | Owner, Staff for own restaurant, or Admin | none | 200 `{ order }` | implemented |
| GET | `/api/orders/restaurant/:restaurantId` | Staff for own restaurant, or Admin | `status`, `page`, `limit` | 200 paginated orders | implemented |
| PATCH | `/api/orders/:id/status` | Staff for own restaurant, or Admin | `{ status }` | 200 `{ order }` | implemented |
| GET | `/api/admin/orders` | Admin | `status`, `restaurantId`, `q` (order-number search), `from`, `to`, `page`, `limit` | 200 paginated orders | implemented |

### Placing an order

`expectedTotal` is the total the customer saw on the checkout screen. The server recalculates everything from database prices. If the recalculated total differs from `expectedTotal`, the server returns 409 `PRICE_CHANGED` with `details: { newTotal }` and saves nothing. The client then shows the new total and asks the customer to confirm.

Checks run in this order, and the first failure is returned:

| Step | Failure code | HTTP |
|---|---|---|
| Items array is not empty | `CART_EMPTY` | 400 |
| At most 30 line items | `CART_TOO_LARGE` | 400 |
| Every `foodId` exists | `FOOD_NOT_FOUND` | 404 |
| All foods belong to `restaurantId` | `MIXED_RESTAURANTS` | 409 |
| Restaurant is open | `RESTAURANT_CLOSED` | 409 |
| Every food is available (details lists the names) | `ITEM_UNAVAILABLE` | 409 |
| Quantities are integers from 1 to 10 | `INVALID_QUANTITY` | 400 |
| Subtotal meets `minOrder` | `BELOW_MINIMUM_ORDER` | 409 |
| Address and phone are valid | `VALIDATION_ERROR` | 400 |
| Recalculated total equals `expectedTotal` | `PRICE_CHANGED` | 409 |

### Status transitions

| From | To | Who |
|---|---|---|
| PLACED | CONFIRMED, CANCELLED | Staff, Admin. Customer may cancel from PLACED. |
| CONFIRMED | PREPARING, CANCELLED | Staff, Admin. Staff may cancel from CONFIRMED. |
| PREPARING | OUT_FOR_DELIVERY | Staff, Admin |
| OUT_FOR_DELIVERY | DELIVERED | Staff, Admin |
| DELIVERED, CANCELLED | none (terminal) | none |

Any other transition returns 409 `INVALID_TRANSITION`.

## Phase 2 (not in MVP, listed so the shapes are agreed early)

- `POST /api/reviews`, `GET /api/restaurants/:id/reviews`
- `POST /api/coupons/validate`
- `GET|POST|PATCH|DELETE /api/cart`

Do not implement these in the MVP.
