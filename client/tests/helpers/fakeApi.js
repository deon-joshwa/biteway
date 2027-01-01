import { vi } from 'vitest';

// Fetch-level test double for the component tests. It implements the
// docs/api.md response shapes over small in-file fixtures so pages render
// against real-API-shaped payloads (no restaurantName on foods, paginated
// lists, PRICE_CHANGED details { newTotal }, 400 VALIDATION_ERROR for a 6th
// address). This is test infrastructure only — the runtime client has no
// mock mode anymore (see src/services/apiClient.js).
const img = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&q=70`;

export const RESTAURANTS = [
  {
    id: '665f1a2b3c4d5e6f7a8b9c01',
    name: 'Coastal Spice Kitchen',
    description: 'Coastal Karnataka home cooking, coconut and byadgi chilli',
    cuisine: ['South Indian', 'Seafood'],
    address: 'Hampankatta, Mangaluru',
    image: img('photo-1585937421612-70a008356fbe'),
    rating: 4.4,
    reviewCount: 128,
    isOpen: true,
    minOrder: 9900,
  },
  {
    id: '665f1a2b3c4d5e6f7a8b9d02',
    name: 'Malabar Biryani House',
    description: 'Dum biryanis and Malabar parottas, Friday specials',
    cuisine: ['Biryani', 'Mughlai'],
    address: 'Bejai, Mangaluru',
    image: img('photo-1589302168068-964664d93dc0'),
    rating: 4.6,
    reviewCount: 342,
    isOpen: true,
    minOrder: 14900,
  },
  {
    id: '665f1a2b3c4d5e6f7a8b9d03',
    name: 'Napoli Slice',
    description: 'Wood-fired pizzas and garlic breadsticks',
    cuisine: ['Italian', 'Pizza'],
    address: 'Kadri Road, Mangaluru',
    image: img('photo-1513104890138-7c749659a591'),
    rating: 4.2,
    reviewCount: 98,
    isOpen: false,
    minOrder: 19900,
  },
];

const R = { coastal: RESTAURANTS[0].id, malabar: RESTAURANTS[1].id, napoli: RESTAURANTS[2].id };

export const FOODS = [
  {
    id: '665f1a2b3c4d5e6f7a8c01',
    restaurantId: R.coastal,
    name: 'Neer Dosa',
    description: 'Thin rice crepes with coconut chutney',
    category: 'Breakfast',
    price: 6000,
    image: img('photo-1630383249896-424e482df921'),
    isVeg: true,
    isAvailable: true,
  },
  {
    id: '665f1a2b3c4d5e6f7a8c02',
    restaurantId: R.coastal,
    name: 'Solkadhi',
    description: 'Kokum and coconut cooler',
    category: 'Beverages',
    price: 5000,
    image: img('photo-1610970881699-44a5587cabec'),
    isVeg: true,
    isAvailable: false,
  },
  {
    id: '665f1a2b3c4d5e6f7a8c03',
    restaurantId: R.malabar,
    name: 'Chicken Dum Biryani',
    description: 'Seeraga samba dum biryani with mirchi salna',
    category: 'Biryani',
    price: 17900,
    image: img('photo-1589302168068-964664d93dc0'),
    isVeg: false,
    isAvailable: true,
  },
  {
    id: '665f1a2b3c4d5e6f7a8c04',
    restaurantId: R.napoli,
    name: 'Margherita Classica',
    description: 'San Marzano tomato, fior di latte, basil',
    category: 'Pizza',
    price: 19900,
    image: img('photo-1574071318508-1cdbab80d002'),
    isVeg: true,
    isAvailable: true,
  },
];

const INITIAL_USERS = [
  {
    id: '665f1a2b3c4d5e6f7a8b9e01',
    name: 'Asha Rao',
    email: 'customer@example.com',
    password: 'password123',
    phone: '9876543210',
    role: 'customer',
    restaurantId: null,
    addresses: [
      { id: '665f1a2b3c4d5e6f7aace01', label: 'Home', line: '12 Lalbagh Road', city: 'Mangaluru', pincode: '575003' },
    ],
  },
  {
    id: '665f1a2b3c4d5e6f7a8b9e02',
    name: 'Admin A',
    email: 'admin@example.com',
    password: 'password123',
    phone: '9876543211',
    role: 'admin',
    restaurantId: null,
    addresses: [],
  },
  {
    id: '665f1a2b3c4d5e6f7a8b9e03',
    name: 'Staff S',
    email: 'staff@example.com',
    password: 'password123',
    phone: '9876543212',
    role: 'restaurant_staff',
    restaurantId: R.coastal,
    addresses: [],
  },
];

const SEED_COUPONS = [
  {
    id: '665f1a2b3c4d5e6f7a8b9c99',
    code: 'WELCOME10',
    description: '10% off your order, capped at ₹500',
    discountType: 'percent',
    discountValue: 10,
    maxDiscountPaise: 50000,
    minimumOrderPaise: 9900,
    expiresAt: null,
    isActive: true,
    restaurantId: null,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: '665f1a2b3c4d5e6f7a8b9c98',
    code: 'FLAT50',
    description: '₹50 off orders of ₹199 or more',
    discountType: 'flat',
    discountValue: 5000,
    maxDiscountPaise: null,
    minimumOrderPaise: 19900,
    expiresAt: null,
    isActive: true,
    restaurantId: null,
    createdAt: '2026-01-01T00:00:00.000Z',
  },
];

export const fakeState = {
  restaurants: [],
  foods: [],
  users: [],
  orders: [],
  reviews: [],
  coupons: [],
  uploads: [],
  sessionEmail: null,
  // Test-only: delays GET /api/restaurants so race-sensitive pages can be
  // exercised (see the Search closed-restaurant gate test).
  restaurantDelayMs: 0,
};

export function resetFakeApi() {
  fakeState.restaurants = structuredClone(RESTAURANTS);
  fakeState.foods = structuredClone(FOODS);
  fakeState.users = structuredClone(INITIAL_USERS);
  fakeState.orders = [];
  fakeState.reviews = [];
  fakeState.coupons = structuredClone(SEED_COUPONS);
  fakeState.uploads = [];
  fakeState.sessionEmail = null;
  fakeState.restaurantDelayMs = 0;
}

export function setSession(email) {
  fakeState.sessionEmail = email;
}

function publicUser(user) {
  if (!user) return null;
  const { password: _password, ...rest } = user;
  return structuredClone(rest);
}

function currentUser() {
  return fakeState.users.find((u) => u.email === fakeState.sessionEmail) || null;
}

function jsonResponse(status, payload) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function errorResponse(status, code, message, details = []) {
  return jsonResponse(status, { error: { code, message, details } });
}

function paginate(items, searchParams) {
  const page = Math.max(1, Number(searchParams.get('page')) || 1);
  const limit = Math.min(50, Math.max(1, Number(searchParams.get('limit')) || 20));
  return { data: items.slice((page - 1) * limit, page * limit), page, limit, total: items.length };
}

class FakeApiError {
  constructor(status, code, message, details = []) {
    this.status = status;
    this.code = code;
    this.message = message;
    this.details = details;
  }
}

function computeQuote(restaurantId, items, couponCode = null) {
  const list = Array.isArray(items) ? items : [];
  if (list.length === 0) throw new FakeApiError(400, 'CART_EMPTY', 'Cart is empty.');
  if (list.length > 30) throw new FakeApiError(400, 'CART_TOO_LARGE', 'Cart has more than 30 line items.');
  const byId = new Map(fakeState.foods.map((f) => [f.id, f]));
  const missing = [...new Set(list.map((i) => i.foodId).filter((id) => !byId.has(id)))];
  if (missing.length) throw new FakeApiError(404, 'FOOD_NOT_FOUND', 'One or more items were not found.', missing);
  const foods = list.map((i) => byId.get(i.foodId));
  if (foods.some((f) => f.restaurantId !== restaurantId)) {
    throw new FakeApiError(409, 'MIXED_RESTAURANTS', 'Items belong to more than one restaurant.');
  }
  const restaurant = fakeState.restaurants.find((r) => r.id === restaurantId);
  if (!restaurant) throw new FakeApiError(404, 'NOT_FOUND', 'Restaurant not found.');
  if (!restaurant.isOpen) throw new FakeApiError(409, 'RESTAURANT_CLOSED', 'Restaurant is currently closed.');
  const unavailable = [...new Set(foods.filter((f) => !f.isAvailable).map((f) => f.name))];
  if (unavailable.length) {
    throw new FakeApiError(409, 'ITEM_UNAVAILABLE', 'Some items are no longer available.', unavailable);
  }
  if (list.some((i) => !Number.isInteger(i.quantity) || i.quantity < 1 || i.quantity > 10)) {
    throw new FakeApiError(400, 'INVALID_QUANTITY', 'Quantities must be integers between 1 and 10.');
  }
  const lines = list.map((i) => {
    const f = byId.get(i.foodId);
    return { foodId: f.id, name: f.name, unitPrice: f.price, quantity: i.quantity, lineTotal: f.price * i.quantity };
  });
  const subtotal = lines.reduce((sum, l) => sum + l.lineTotal, 0);
  if (subtotal < restaurant.minOrder) {
    throw new FakeApiError(409, 'BELOW_MINIMUM_ORDER', 'Subtotal is below the restaurant minimum order.', [
      `Minimum order is ${restaurant.minOrder} paise.`,
    ]);
  }
  let discount = 0;
  let couponCodeOut = '';
  if (couponCode) {
    const code = String(couponCode).toUpperCase();
    const coupon = fakeState.coupons.find((c) => c.code === code);
    if (!coupon) throw new FakeApiError(404, 'COUPON_NOT_FOUND', 'Coupon code not found.');
    if (!coupon.isActive) throw new FakeApiError(409, 'COUPON_INACTIVE', 'This coupon is no longer active.');
    if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() <= Date.now()) {
      throw new FakeApiError(409, 'COUPON_EXPIRED', 'This coupon has expired.');
    }
    if (coupon.restaurantId && coupon.restaurantId !== restaurantId) {
      throw new FakeApiError(409, 'COUPON_NOT_APPLICABLE', 'This coupon does not apply to this restaurant.');
    }
    if (subtotal < (coupon.minimumOrderPaise || 0)) {
      throw new FakeApiError(409, 'COUPON_MIN_NOT_MET', 'Order subtotal is below this coupon minimum.', [
        `Minimum order for this coupon is ${coupon.minimumOrderPaise} paise.`,
      ]);
    }
    discount =
      coupon.discountType === 'percent'
        ? Math.floor((subtotal * coupon.discountValue) / 100)
        : coupon.discountValue;
    if (coupon.maxDiscountPaise !== null && coupon.maxDiscountPaise !== undefined) {
      discount = Math.min(discount, coupon.maxDiscountPaise);
    }
    discount = Math.min(discount, subtotal);
    couponCodeOut = coupon.code;
  }
  const discountedSubtotal = subtotal - discount;
  const deliveryFee = discountedSubtotal >= 49900 ? 0 : 4000;
  const tax = Math.floor((discountedSubtotal * 5 + 50) / 100);
  return { subtotal, deliveryFee, tax, discount, couponCode: couponCodeOut, total: discountedSubtotal + deliveryFee + tax, lines };
}

async function fakeFetch(url, options = {}) {
  const u = new URL(String(url), 'http://localhost');
  const path = u.pathname;
  const method = (options.method || 'GET').toUpperCase();
  let body = {};
  try {
    body = options.body ? JSON.parse(options.body) : {};
  } catch {
    body = {};
  }
  const sp = u.searchParams;
  const me = currentUser();

  if (fakeState.restaurantDelayMs && path === '/api/restaurants' && method === 'GET') {
    await new Promise((resolve) => setTimeout(resolve, fakeState.restaurantDelayMs));
  }

  // Auth
  if (path === '/api/auth/me' && method === 'GET') {
    return me ? jsonResponse(200, { user: publicUser(me) }) : errorResponse(401, 'UNAUTHENTICATED', 'Authentication required.');
  }
  if (path === '/api/auth/register' && method === 'POST') {
    const email = String(body.email || '').trim().toLowerCase();
    if (fakeState.users.some((x) => x.email === email)) {
      return errorResponse(409, 'EMAIL_TAKEN', 'A user with this email already exists.');
    }
    const user = {
      id: `665f1a2b3c4d5e6f7a8b9f${String(fakeState.users.length + 10)}`,
      name: String(body.name || '').trim(),
      email,
      password: String(body.password || ''),
      phone: String(body.phone || '').trim(),
      role: 'customer',
      restaurantId: null,
      addresses: [],
    };
    fakeState.users.push(user);
    fakeState.sessionEmail = email;
    return jsonResponse(201, { user: publicUser(user) });
  }
  if (path === '/api/auth/login' && method === 'POST') {
    const email = String(body.email || '').trim().toLowerCase();
    const user = fakeState.users.find((x) => x.email === email);
    if (!user || user.password !== String(body.password || '')) {
      return errorResponse(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
    }
    fakeState.sessionEmail = email;
    return jsonResponse(200, { user: publicUser(user) });
  }
  if (path === '/api/auth/logout' && method === 'POST') {
    if (!me) return errorResponse(401, 'UNAUTHENTICATED', 'Authentication required.');
    fakeState.sessionEmail = null;
    return new Response(null, { status: 204 });
  }
  if (path === '/api/auth/forgot-password' && method === 'POST') {
    // Anti-enumeration: identical generic response whether or not the account exists.
    return jsonResponse(200, { message: 'If an account exists for that email, reset instructions will be sent.' });
  }
  if (path === '/api/auth/change-password' && method === 'POST') {
    if (!me) return errorResponse(401, 'UNAUTHENTICATED', 'Authentication required.');
    if (me.password !== body.currentPassword) {
      return errorResponse(401, 'INVALID_CREDENTIALS', 'Current password is incorrect.');
    }
    if (!body.newPassword || body.newPassword.length < 8) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Validation failed.', ['newPassword: String must contain at least 8 character(s)']);
    }
    if (body.newPassword === body.currentPassword) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Validation failed.', ['newPassword: must be different from the current password.']);
    }
    me.password = body.newPassword;
    return jsonResponse(200, { user: publicUser(me) });
  }
  if (path === '/api/auth/me' && method === 'PATCH') {
    if (!me) return errorResponse(401, 'UNAUTHENTICATED', 'Authentication required.');
    if (body.name !== undefined) me.name = String(body.name).trim();
    if (body.phone !== undefined) me.phone = String(body.phone).trim();
    return jsonResponse(200, { user: publicUser(me) });
  }
  if (path === '/api/auth/me/addresses' && method === 'POST') {
    if (!me) return errorResponse(401, 'UNAUTHENTICATED', 'Authentication required.');
    if ((me.addresses || []).length >= 5) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Validation failed.', [
        'addresses: Maximum of 5 saved addresses reached.',
      ]);
    }
    me.addresses.push({
      id: `665f1a2b3c4d5e6f7a8ba${String(Date.now()).slice(-6)}`,
      label: String(body.label || '').trim(),
      line: String(body.line || '').trim(),
      city: String(body.city || '').trim(),
      pincode: String(body.pincode || '').trim(),
    });
    return jsonResponse(201, { user: publicUser(me) });
  }
  const addressMatch = path.match(/^\/api\/auth\/me\/addresses\/(.+)$/);
  if (addressMatch && method === 'DELETE') {
    if (!me) return errorResponse(401, 'UNAUTHENTICATED', 'Authentication required.');
    me.addresses = (me.addresses || []).filter((a) => a.id !== addressMatch[1]);
    return jsonResponse(200, { user: publicUser(me) });
  }

  // Restaurants
  if (path === '/api/restaurants' && method === 'GET') {
    let items = fakeState.restaurants;
    if (sp.get('cuisine')) {
      const c = sp.get('cuisine').toLowerCase();
      items = items.filter((r) => r.cuisine.some((x) => x.toLowerCase() === c));
    }
    if (sp.get('minRating')) items = items.filter((r) => r.rating >= Number(sp.get('minRating')));
    if (sp.get('q')) {
      const q = sp.get('q').toLowerCase();
      items = items.filter((r) => `${r.name} ${r.description} ${r.address}`.toLowerCase().includes(q));
    }
    return jsonResponse(200, paginate(items, sp));
  }
  if (path === '/api/restaurants' && method === 'POST') {
    const restaurant = {
      id: `665f1a2b3c4d5e6f7a8b9d${String(Date.now()).slice(-4)}`,
      rating: 0,
      reviewCount: 0,
      isOpen: true,
      minOrder: 9900,
      ...body,
    };
    fakeState.restaurants.push(restaurant);
    return jsonResponse(201, { restaurant });
  }
  const menuMatch = path.match(/^\/api\/restaurants\/([^/]+)\/menu$/);
  if (menuMatch && method === 'GET') {
    const restaurant = fakeState.restaurants.find((r) => r.id === menuMatch[1]);
    if (!restaurant) return errorResponse(404, 'NOT_FOUND', 'Restaurant not found.');
    let items = fakeState.foods.filter((f) => f.restaurantId === menuMatch[1]);
    if (sp.get('category')) {
      const c = sp.get('category').toLowerCase();
      items = items.filter((f) => f.category.toLowerCase() === c);
    }
    if (sp.get('veg') !== null) items = items.filter((f) => f.isVeg === (sp.get('veg') === 'true'));
    if (sp.get('maxPrice')) items = items.filter((f) => f.price <= Number(sp.get('maxPrice')));
    return jsonResponse(200, { data: items });
  }
  const reviewsMatch = path.match(/^\/api\/restaurants\/([^/]+)\/reviews$/);
  if (reviewsMatch && method === 'GET') {
    const restaurant = fakeState.restaurants.find((r) => r.id === reviewsMatch[1]);
    if (!restaurant) return errorResponse(404, 'NOT_FOUND', 'Restaurant not found.');
    const items = fakeState.reviews
      .filter((r) => r.restaurantId === reviewsMatch[1])
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
      .map((r) => ({
        ...r,
        user: { id: r.userId, name: fakeState.users.find((u) => u.id === r.userId)?.name || 'Customer' },
      }));
    return jsonResponse(200, paginate(items, sp));
  }
  const restaurantMatch = path.match(/^\/api\/restaurants\/([^/]+)$/);
  if (restaurantMatch && method === 'GET') {
    const restaurant = fakeState.restaurants.find((r) => r.id === restaurantMatch[1]);
    return restaurant
      ? jsonResponse(200, { restaurant })
      : errorResponse(404, 'NOT_FOUND', 'Restaurant not found.');
  }
  if (restaurantMatch && method === 'PATCH') {
    const restaurant = fakeState.restaurants.find((r) => r.id === restaurantMatch[1]);
    if (!restaurant) return errorResponse(404, 'NOT_FOUND', 'Restaurant not found.');
    Object.assign(restaurant, body);
    return jsonResponse(200, { restaurant });
  }

  // Foods
  if (path === '/api/foods' && method === 'GET') {
    let items = fakeState.foods;
    if (sp.get('restaurantId')) items = items.filter((f) => f.restaurantId === sp.get('restaurantId'));
    if (sp.get('q')) {
      const q = sp.get('q').toLowerCase();
      items = items.filter((f) => `${f.name} ${f.description}`.toLowerCase().includes(q));
    }
    if (sp.get('category')) {
      const c = sp.get('category').toLowerCase();
      items = items.filter((f) => f.category.toLowerCase() === c);
    }
    if (sp.get('veg') !== null) items = items.filter((f) => f.isVeg === (sp.get('veg') === 'true'));
    if (sp.get('minPrice')) items = items.filter((f) => f.price >= Number(sp.get('minPrice')));
    if (sp.get('maxPrice')) items = items.filter((f) => f.price <= Number(sp.get('maxPrice')));
    return jsonResponse(200, paginate(items, sp));
  }
  if (path === '/api/foods' && method === 'POST') {
    const food = { id: `665f1a2b3c4d5e6f7a8c${String(Date.now()).slice(-4)}`, isAvailable: true, ...body };
    fakeState.foods.push(food);
    return jsonResponse(201, { food });
  }
  const foodMatch = path.match(/^\/api\/foods\/([^/]+)$/);
  if (foodMatch && method === 'PATCH') {
    const food = fakeState.foods.find((f) => f.id === foodMatch[1]);
    if (!food) return errorResponse(404, 'FOOD_NOT_FOUND', 'Food not found.');
    Object.assign(food, body);
    return jsonResponse(200, { food });
  }
  if (foodMatch && method === 'DELETE') {
    const food = fakeState.foods.find((f) => f.id === foodMatch[1]);
    if (!food) return errorResponse(404, 'FOOD_NOT_FOUND', 'Food not found.');
    food.isAvailable = false;
    return jsonResponse(200, { food });
  }

  // Admin users (staff/admin account management)
  if (path === '/api/admin/users' && method === 'GET') {
    let items = fakeState.users.filter((u) => u.role === 'restaurant_staff' || u.role === 'admin');
    if (sp.get('role')) items = items.filter((u) => u.role === sp.get('role'));
    return jsonResponse(200, paginate(items.map(publicUser), sp));
  }
  if (path === '/api/admin/users' && method === 'POST') {
    if (!body.password || body.password.length < 8) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Validation failed.', ['password: String must contain at least 8 character(s)']);
    }
    if (!/^[6-9]\d{9}$/.test(body.phone || '')) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Validation failed.', ['phone: phone must be a 10-digit Indian mobile number']);
    }
    const email = String(body.email || '').toLowerCase();
    if (fakeState.users.some((u) => u.email === email)) {
      return errorResponse(409, 'EMAIL_TAKEN', 'A user with this email already exists.');
    }
    const role = body.role || 'restaurant_staff';
    if (role === 'restaurant_staff' && !fakeState.restaurants.some((r) => r.id === body.restaurantId)) {
      return errorResponse(404, 'NOT_FOUND', 'Restaurant not found.');
    }
    const user = {
      id: `665f1a2b3c4d5e6f7a8b9e${Math.floor(10 + Math.random() * 89)}`,
      name: body.name,
      email,
      password: body.password,
      phone: body.phone,
      role,
      restaurantId: role === 'restaurant_staff' ? body.restaurantId : null,
      addresses: [],
    };
    fakeState.users.push(user);
    return jsonResponse(201, { user: publicUser(user) });
  }
  const adminUserMatch = path.match(/^\/api\/admin\/users\/([^/]+)$/);
  if (adminUserMatch && method === 'DELETE') {
    const index = fakeState.users.findIndex((u) => u.id === adminUserMatch[1]);
    if (index === -1) return errorResponse(404, 'NOT_FOUND', 'User not found.');
    const target = fakeState.users[index];
    if (me && me.id === target.id) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Validation failed.', ['You cannot delete your own account.']);
    }
    if (target.role === 'customer') {
      return errorResponse(400, 'VALIDATION_ERROR', 'Validation failed.', ['This endpoint manages staff/admin accounts only.']);
    }
    fakeState.users.splice(index, 1);
    return jsonResponse(200, { user: publicUser(target) });
  }

  // Reviews, coupons, stats, uploads (Phase 2)
  if (path === '/api/reviews' && method === 'POST') {
    if (!me) return errorResponse(401, 'UNAUTHENTICATED', 'Authentication required.');
    const order = fakeState.orders.find((o) => o.id === body.orderId);
    if (!order) return errorResponse(404, 'NOT_FOUND', 'Order not found.');
    if (order.userId !== me.id) return errorResponse(403, 'FORBIDDEN', 'You can only review your own orders.');
    if (order.restaurantId !== body.restaurantId) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Validation failed.', ['restaurantId: does not match the order restaurant.']);
    }
    if (order.status !== 'DELIVERED') {
      return errorResponse(409, 'ORDER_NOT_DELIVERED', 'Only delivered orders can be reviewed.');
    }
    if (fakeState.reviews.some((r) => r.orderId === order.id)) {
      return errorResponse(409, 'REVIEW_ALREADY_EXISTS', 'This order has already been reviewed.');
    }
    if (!Number.isInteger(body.rating) || body.rating < 1 || body.rating > 5) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Validation failed.', ['rating: Number must be between 1 and 5']);
    }
    const review = {
      id: `review-${Date.now()}`,
      userId: me.id,
      restaurantId: order.restaurantId,
      orderId: order.id,
      rating: body.rating,
      comment: body.comment || '',
      createdAt: new Date().toISOString(),
    };
    fakeState.reviews.push(review);
    const restaurant = fakeState.restaurants.find((r) => r.id === order.restaurantId);
    if (restaurant) {
      const own = fakeState.reviews.filter((r) => r.restaurantId === order.restaurantId);
      restaurant.reviewCount = own.length;
      restaurant.rating = Math.round((own.reduce((s, r) => s + r.rating, 0) / own.length) * 10) / 10;
    }
    return jsonResponse(201, { review: { ...review, user: { id: me.id, name: me.name } } });
  }
  if (path === '/api/coupons/validate' && method === 'POST') {
    if (!me) return errorResponse(401, 'UNAUTHENTICATED', 'Authentication required.');
    try {
      const pricing = computeQuote(body.restaurantId, body.items, body.code);
      const coupon = fakeState.coupons.find((c) => c.code === String(body.code || '').toUpperCase());
      return jsonResponse(200, {
        coupon: coupon ? { ...coupon } : null,
        discount: pricing.discount,
        subtotal: pricing.subtotal,
        total: pricing.total,
      });
    } catch (e) {
      return errorResponse(e.status, e.code, e.message, e.details);
    }
  }
  if (path === '/api/admin/stats' && method === 'GET') {
    const from = sp.get('from') ? new Date(sp.get('from')).getTime() : null;
    const to = sp.get('to') ? new Date(sp.get('to')).getTime() : null;
    const inRange = (o) => {
      const t = new Date(o.createdAt).getTime();
      return (!from || t >= from) && (!to || t <= to);
    };
    const rangeOrders = fakeState.orders.filter(inRange);
    const delivered = rangeOrders.filter((o) => o.status === 'DELIVERED');
    const revenuePaise = delivered.reduce((s, o) => s + (o.total || 0), 0);
    const byStatus = { PLACED: 0, CONFIRMED: 0, PREPARING: 0, OUT_FOR_DELIVERY: 0, DELIVERED: 0, CANCELLED: 0 };
    for (const o of rangeOrders) if (byStatus[o.status] !== undefined) byStatus[o.status] += 1;
    const todayStart = new Date();
    todayStart.setUTCHours(0, 0, 0, 0);
    const todayOrders = fakeState.orders.filter((o) => new Date(o.createdAt).getTime() >= todayStart.getTime());
    const byRest = new Map();
    for (const o of rangeOrders) {
      if (!byRest.has(o.restaurantId)) byRest.set(o.restaurantId, { restaurantId: o.restaurantId, orders: 0, revenuePaise: 0 });
      const e = byRest.get(o.restaurantId);
      e.orders += 1;
      if (o.status === 'DELIVERED') e.revenuePaise += o.total || 0;
    }
    const topRestaurants = [...byRest.values()]
      .sort((a, b) => b.revenuePaise - a.revenuePaise || b.orders - a.orders)
      .slice(0, 5)
      .map((e) => ({ ...e, name: fakeState.restaurants.find((r) => r.id === e.restaurantId)?.name || 'Restaurant' }));
    return jsonResponse(200, {
      range: { from: sp.get('from'), to: sp.get('to') },
      totals: {
        orders: rangeOrders.length,
        revenuePaise,
        avgOrderValuePaise: delivered.length ? Math.round(revenuePaise / delivered.length) : 0,
      },
      today: {
        orders: todayOrders.length,
        revenuePaise: todayOrders.filter((o) => o.status === 'DELIVERED').reduce((s, o) => s + (o.total || 0), 0),
      },
      byStatus,
      topRestaurants,
    });
  }
  if (path === '/api/uploads/images' && method === 'POST') {
    const file = options.body && typeof options.body.get === 'function' ? options.body.get('image') : null;
    if (!file || typeof file === 'string') {
      return errorResponse(400, 'VALIDATION_ERROR', 'Validation failed.', ['image: a file is required.']);
    }
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      return errorResponse(400, 'VALIDATION_ERROR', 'Image must be JPEG, PNG or WebP.');
    }
    const id = Array.from({ length: 24 }, () => '0123456789abcdef'[Math.floor(Math.random() * 16)]).join('');
    fakeState.uploads.push({ id, contentType: file.type, size: file.size || 0 });
    return jsonResponse(201, { image: { id, url: `/api/uploads/${id}`, contentType: file.type, size: file.size || 0 } });
  }
  const uploadMatch = path.match(/^\/api\/uploads\/([^/]+)$/);
  if (uploadMatch && method === 'GET') {
    const upload = fakeState.uploads.find((u) => u.id === uploadMatch[1]);
    if (!upload) return errorResponse(404, 'NOT_FOUND', 'Image not found.');
    return new Response(new Blob(['fake-image'], { type: upload.contentType }), { status: 200 });
  }

  // Orders (specific routes before /:id)
  if (path === '/api/orders/quote' && method === 'POST') {
    if (!me) return errorResponse(401, 'UNAUTHENTICATED', 'Authentication required.');
    try {
      return jsonResponse(200, computeQuote(body.restaurantId, body.items, body.couponCode || null));
    } catch (e) {
      return errorResponse(e.status, e.code, e.message, e.details);
    }
  }
  if (path === '/api/orders/my' && method === 'GET') {
    if (!me) return errorResponse(401, 'UNAUTHENTICATED', 'Authentication required.');
    const mine = fakeState.orders
      .filter((o) => o.userId === me.id)
      .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
    return jsonResponse(200, paginate(mine, sp));
  }
  const restaurantOrdersMatch = path.match(/^\/api\/orders\/restaurant\/([^/]+)$/);
  if (restaurantOrdersMatch && method === 'GET') {
    let items = fakeState.orders.filter((o) => o.restaurantId === restaurantOrdersMatch[1]);
    if (sp.get('status')) items = items.filter((o) => o.status === sp.get('status'));
    return jsonResponse(200, paginate(items, sp));
  }
  if (path === '/api/admin/orders' && method === 'GET') {
    let items = [...fakeState.orders];
    if (sp.get('status')) items = items.filter((o) => o.status === sp.get('status'));
    return jsonResponse(200, paginate(items, sp));
  }
  if (path === '/api/orders' && method === 'POST') {
    if (!me) return errorResponse(401, 'UNAUTHENTICATED', 'Authentication required.');
    try {
      const pricing = computeQuote(body.restaurantId, body.items, body.couponCode || null);
      if (body.expectedTotal !== pricing.total) {
        return errorResponse(409, 'PRICE_CHANGED', 'Prices have changed. Review the new total and confirm.', {
          newTotal: pricing.total,
        });
      }
      const now = new Date();
      const stamp = `${String(now.getFullYear()).slice(2)}${String(now.getMonth() + 1).padStart(2, '0')}${String(
        now.getDate(),
      ).padStart(2, '0')}`;
      const order = {
        id: `order-${Date.now()}`,
        orderNumber: `BW-${stamp}-${String(fakeState.orders.length + 1).padStart(4, '0')}`,
        userId: me.id,
        restaurantId: body.restaurantId,
        items: pricing.lines,
        deliveryAddress: body.deliveryAddress,
        contactPhone: body.contactPhone,
        instructions: body.instructions || '',
        paymentMethod: 'COD',
        subtotal: pricing.subtotal,
        deliveryFee: pricing.deliveryFee,
        tax: pricing.tax,
        discount: pricing.discount,
        couponCode: pricing.couponCode || '',
        total: pricing.total,
        status: 'PLACED',
        statusHistory: [{ status: 'PLACED', at: now.toISOString(), by: me.id }],
        createdAt: now.toISOString(),
      };
      fakeState.orders.unshift(order);
      return jsonResponse(201, { order });
    } catch (e) {
      return errorResponse(e.status, e.code, e.message, e.details);
    }
  }
  const statusMatch = path.match(/^\/api\/orders\/([^/]+)\/status$/);
  if (statusMatch && method === 'PATCH') {
    const order = fakeState.orders.find((o) => o.id === statusMatch[1]);
    if (!order) return errorResponse(404, 'NOT_FOUND', 'Order not found.');
    order.status = String(body.status || order.status);
    order.statusHistory.push({ status: order.status, at: new Date().toISOString(), by: me?.id || 'unknown' });
    return jsonResponse(200, { order });
  }
  const orderMatch = path.match(/^\/api\/orders\/([^/]+)$/);
  if (orderMatch && method === 'GET') {
    const order = fakeState.orders.find((o) => o.id === orderMatch[1]);
    return order ? jsonResponse(200, { order }) : errorResponse(404, 'NOT_FOUND', 'Order not found.');
  }

  return errorResponse(404, 'NOT_FOUND', `Route ${method} ${path} not found`);
}

export function installFakeApi() {
  resetFakeApi();
  vi.stubGlobal('fetch', fakeFetch);
}
