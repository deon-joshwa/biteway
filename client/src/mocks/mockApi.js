import { DEMO_USERS, FOODS, RESTAURANTS } from './mockData.js';
import { ApiError } from '../utils/apiError.js';

// In-memory mock implementations of the docs/api.md endpoints used by F01-F03.
// Auth/order mocks are added with F04/F06 and live in this same module so the
// service layer never changes its signatures. Mocks are removed in the F09 switch-over.
const delay = (ms = 140) => new Promise((resolve) => setTimeout(resolve, ms));

function paginate(items, { page = 1, limit = 20 } = {}) {
  const p = Math.max(1, Number(page) || 1);
  const l = Math.min(50, Math.max(1, Number(limit) || 20));
  const start = (p - 1) * l;
  return { data: items.slice(start, start + l), page: p, limit: l, total: items.length };
}

const includesOpt = (value, needle) =>
  !needle || String(value).toLowerCase().includes(String(needle).toLowerCase());

export async function listRestaurants(params = {}) {
  await delay();
  const items = RESTAURANTS.filter(
    (r) =>
      (!params.cuisine || r.cuisine.some((c) => c.toLowerCase() === String(params.cuisine).toLowerCase())) &&
      (!params.minRating || r.rating >= Number(params.minRating)) &&
      (includesOpt(r.name, params.q) || includesOpt(r.description, params.q)),
  );
  return paginate(items, params);
}

export async function getRestaurant(id) {
  await delay();
  const found = RESTAURANTS.find((r) => r.id === id);
  if (!found) throw new ApiError('NOT_FOUND', 'Restaurant not found', 404);
  return { restaurant: found };
}

export async function getMenu(restaurantId, params = {}) {
  await delay();
  const restaurant = RESTAURANTS.find((r) => r.id === restaurantId);
  if (!restaurant) throw new ApiError('NOT_FOUND', 'Restaurant not found', 404);
  const veg = params.veg === true || params.veg === 'true';
  const items = FOODS.filter(
    (f) =>
      f.restaurantId === restaurantId &&
      (!params.category || f.category.toLowerCase() === String(params.category).toLowerCase()) &&
      (!veg || f.isVeg) &&
      (!params.maxPrice || f.price <= Number(params.maxPrice)),
  );
  return { data: items };
}

export async function searchFoods(params = {}) {
  await delay();
  const veg = params.veg === true || params.veg === 'true';
  const items = FOODS.filter(
    (f) =>
      (includesOpt(f.name, params.q) || includesOpt(f.description, params.q)) &&
      (!params.category || f.category.toLowerCase() === String(params.category).toLowerCase()) &&
      (!veg || f.isVeg) &&
      (!params.minPrice || f.price >= Number(params.minPrice)) &&
      (!params.maxPrice || f.price <= Number(params.maxPrice)),
  ).map((f) => ({ ...f, restaurantName: RESTAURANTS.find((r) => r.id === f.restaurantId)?.name }));
  return paginate(items, params);
}

// ---- Auth mocks (F04): session + registered users persist in localStorage ----
const SESSION_KEY = 'biteway_mock_session_email';
const REGISTERED_KEY = 'biteway_mock_registered_users';
const OVERRIDES_KEY = 'biteway_mock_user_overrides';

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}
function writeJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable (tests/private mode): mocks stay in-memory only */
  }
}
function allUsers() {
  const overrides = readJson(OVERRIDES_KEY, {});
  const demos = DEMO_USERS.map((u) => ({ ...structuredClone(u), ...(overrides[u.email] || {}) }));
  return [...demos, ...readJson(REGISTERED_KEY, [])];
}
function saveUser(user) {
  const registered = readJson(REGISTERED_KEY, []);
  const idx = registered.findIndex((u) => u.email === user.email);
  if (idx >= 0) {
    registered[idx] = user;
    writeJson(REGISTERED_KEY, registered);
  } else {
    const overrides = readJson(OVERRIDES_KEY, {});
    overrides[user.email] = { name: user.name, phone: user.phone, addresses: user.addresses };
    writeJson(OVERRIDES_KEY, overrides);
  }
}
function publicUser(user) {
  if (!user) return null;
  const { password: _pw, ...rest } = user;
  return rest;
}
function sessionUser() {
  const email = localStorage.getItem(SESSION_KEY);
  return email ? allUsers().find((u) => u.email === email) || null : null;
}
function requireUser() {
  const user = sessionUser();
  if (!user) throw new ApiError('UNAUTHENTICATED', 'Please log in first', 401);
  return user;
}
let userSeq = 100;
const nextUserId = () => `665f1a2b3c4d5e6f7a8b9f${String(++userSeq).padStart(2, '0')}`;
const nextAddressId = () => `665f1a2b3c4d5e6f7a8ba${String(Date.now()).slice(-6)}`;

export async function register(body) {
  await delay();
  const email = String(body.email || '').trim().toLowerCase();
  if (allUsers().some((u) => u.email.toLowerCase() === email)) {
    throw new ApiError('EMAIL_TAKEN', 'An account with this email already exists', 409);
  }
  const user = {
    id: nextUserId(),
    name: String(body.name || '').trim(),
    email,
    password: String(body.password || ''),
    phone: String(body.phone || '').trim(),
    role: 'customer',
    restaurantId: null,
    addresses: [],
  };
  const registered = readJson(REGISTERED_KEY, []);
  registered.push(user);
  writeJson(REGISTERED_KEY, registered);
  localStorage.setItem(SESSION_KEY, email);
  return { user: publicUser(user) };
}

export async function login(body) {
  await delay();
  const email = String(body.email || '').trim().toLowerCase();
  const user = allUsers().find((u) => u.email.toLowerCase() === email);
  // Same message for unknown email and wrong password (AGENTS.md section 8).
  if (!user || user.password !== String(body.password || '')) {
    throw new ApiError('INVALID_CREDENTIALS', 'Invalid email or password', 401);
  }
  localStorage.setItem(SESSION_KEY, email);
  return { user: publicUser(user) };
}

export async function logout() {
  await delay(30);
  localStorage.removeItem(SESSION_KEY);
  return null;
}

export async function me() {
  await delay(30);
  return { user: publicUser(requireUser()) };
}

export async function updateMe(body) {
  await delay();
  const user = requireUser();
  if (body.name !== undefined) user.name = String(body.name).trim();
  if (body.phone !== undefined) user.phone = String(body.phone).trim();
  saveUser(user);
  return { user: publicUser(user) };
}

export async function addAddress(body) {
  await delay();
  const user = requireUser();
  if ((user.addresses || []).length >= 5) {
    throw new ApiError('VALIDATION_ERROR', 'Maximum 5 saved addresses', 400);
  }
  user.addresses = [
    ...(user.addresses || []),
    {
      id: nextAddressId(),
      label: String(body.label || '').trim(),
      line: String(body.line || '').trim(),
      city: String(body.city || '').trim(),
      pincode: String(body.pincode || '').trim(),
    },
  ];
  saveUser(user);
  return { user: publicUser(user) };
}

export async function deleteAddress(addressId) {
  await delay();
  const user = requireUser();
  user.addresses = (user.addresses || []).filter((a) => a.id !== addressId);
  saveUser(user);
  return { user: publicUser(user) };
}

// ---- Orders mocks (F06): pricing/checks mirror docs/api.md 'Placing an order' exactly ----
const ORDERS_KEY = 'biteway_mock_orders_v1';
const DELIVERY_FEE_PAISE = 4000;
const FREE_DELIVERY_THRESHOLD_PAISE = 49900;
const TAX_PERCENT = 5;

function readOrders() {
  return readJson(ORDERS_KEY, []);
}
function writeOrders(orders) {
  writeJson(ORDERS_KEY, orders);
}

function computeQuote(restaurantId, items) {
  const list = Array.isArray(items) ? items : [];
  if (list.length === 0) throw new ApiError('CART_EMPTY', 'Your cart is empty', 400);
  if (list.length > 30) throw new ApiError('CART_TOO_LARGE', 'Cart has more than 30 line items', 400);

  const foods = list.map((i) => FOODS.find((f) => f.id === i.foodId));
  if (foods.some((f) => !f)) throw new ApiError('FOOD_NOT_FOUND', 'A food item no longer exists', 404);
  if (foods.some((f) => f.restaurantId !== restaurantId)) {
    throw new ApiError('MIXED_RESTAURANTS', 'All items must belong to the same restaurant', 409);
  }
  const restaurant = RESTAURANTS.find((r) => r.id === restaurantId);
  if (!restaurant) throw new ApiError('FOOD_NOT_FOUND', 'Restaurant not found', 404);
  if (!restaurant.isOpen) throw new ApiError('RESTAURANT_CLOSED', 'This restaurant is closed', 409);

  const unavailable = foods.filter((f) => !f.isAvailable).map((f) => f.name);
  if (unavailable.length > 0) {
    throw new ApiError('ITEM_UNAVAILABLE', 'Some items are no longer available', 409, unavailable);
  }
  if (list.some((i) => !Number.isInteger(i.quantity) || i.quantity < 1 || i.quantity > 10)) {
    throw new ApiError('INVALID_QUANTITY', 'Quantities must be integers between 1 and 10', 400);
  }

  const lines = list.map((i) => {
    const f = foods.find((x) => x.id === i.foodId);
    return {
      foodId: f.id,
      name: f.name,
      unitPrice: f.price,
      quantity: i.quantity,
      lineTotal: f.price * i.quantity,
    };
  });
  const subtotal = lines.reduce((sum, l) => sum + l.lineTotal, 0);
  if (subtotal < restaurant.minOrder) {
    throw new ApiError('BELOW_MINIMUM_ORDER', `Minimum order is ${restaurant.minOrder} paise`, 409, {
      minimumOrder: restaurant.minOrder,
      subtotal,
    });
  }
  const deliveryFee = subtotal >= FREE_DELIVERY_THRESHOLD_PAISE ? 0 : DELIVERY_FEE_PAISE;
  const tax = Math.round((subtotal * TAX_PERCENT) / 100);
  const discount = 0;
  return { subtotal, deliveryFee, tax, discount, total: subtotal + deliveryFee + tax - discount, lines };
}

export async function quoteOrder(body) {
  await delay();
  requireUser();
  return computeQuote(body.restaurantId, body.items);
}

export async function placeOrder(body) {
  await delay();
  const user = requireUser();
  const quote = computeQuote(body.restaurantId, body.items);

  const addr = body.deliveryAddress || {};
  const phoneOk = /^[+]?[0-9\s-]{10,15}$/.test(String(body.contactPhone || '').trim());
  const addrOk =
    String(addr.line || '').trim().length >= 8 &&
    String(addr.city || '').trim().length >= 2 &&
    /^\d{6}$/.test(String(addr.pincode || '').trim());
  if (!phoneOk || !addrOk) {
    throw new ApiError('VALIDATION_ERROR', 'Enter a valid delivery address and phone number', 400);
  }
  if (body.expectedTotal !== quote.total) {
    throw new ApiError('PRICE_CHANGED', 'The total has changed. Please confirm the new total.', 409, {
      newTotal: quote.total,
    });
  }

  const orders = readOrders();
  const now = new Date();
  const stamp = `${String(now.getFullYear()).slice(2)}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`;
  const order = {
    id: `665f1a2b3c4d5e6f7a8bb${String(Date.now()).slice(-6)}`,
    orderNumber: `BW-${stamp}-${String(orders.length + 1).padStart(4, '0')}`,
    userId: user.id,
    restaurantId: body.restaurantId,
    items: quote.lines,
    deliveryAddress: {
      line: String(addr.line).trim(),
      city: String(addr.city).trim(),
      pincode: String(addr.pincode).trim(),
    },
    contactPhone: String(body.contactPhone).trim(),
    instructions: String(body.instructions || '').trim(),
    paymentMethod: 'COD',
    subtotal: quote.subtotal,
    deliveryFee: quote.deliveryFee,
    tax: quote.tax,
    discount: quote.discount,
    total: quote.total,
    status: 'PLACED',
    statusHistory: [{ status: 'PLACED', at: now.toISOString(), by: user.id }],
    createdAt: now.toISOString(),
  };
 orders.unshift(order);
  writeOrders(orders);
  return { order };
}

export async function listMyOrders(params = {}) {
  await delay();
  const user = requireUser();
  const mine = readOrders()
    .filter((o) => o.userId === user.id)
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  return paginate(mine, params);
}

export async function getOrder(id) {
  await delay();
  const user = requireUser();
  const order = readOrders().find((o) => o.id === id);
  if (!order) throw new ApiError('NOT_FOUND', 'Order not found', 404);
  const isStaffForOwn = user.role === 'restaurant_staff' && user.restaurantId === order.restaurantId;
  if (order.userId !== user.id && user.role !== 'admin' && !isStaffForOwn) {
    throw new ApiError('FORBIDDEN', 'You cannot view this order', 403);
  }
  return { order };
}

const NEXT_BY_STATUS = {
  PLACED: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['PREPARING', 'CANCELLED'],
  PREPARING: ['OUT_FOR_DELIVERY', 'CANCELLED'],
  OUT_FOR_DELIVERY: ['DELIVERED', 'CANCELLED'],
};

export async function updateOrderStatus(id, body) {
  await delay();
  const user = requireUser();
  const target = String(body.status || '');
  const orders = readOrders();
  const order = orders.find((o) => o.id === id);
  if (!order) throw new ApiError('NOT_FOUND', 'Order not found', 404);

  const isOwner = order.userId === user.id;
  const isStaffForOwn = user.role === 'restaurant_staff' && user.restaurantId === order.restaurantId;
  const isAdmin = user.role === 'admin';
  if (!isOwner && !isStaffForOwn && !isAdmin) {
    throw new ApiError('FORBIDDEN', 'You cannot change this order', 403);
  }
  // Role rules (AGENTS.md section 7): customers cancel only from PLACED;
  // staff/admin advance or cancel; admin may cancel any non-terminal state.
  if (target === 'CANCELLED') {
    const allowed =
      isAdmin || isStaffForOwn || (isOwner && user.role === 'customer' && order.status === 'PLACED');
    if (!allowed && !(isOwner && user.role !== 'customer')) {
      if (user.role === 'customer' && order.status !== 'PLACED') {
        throw new ApiError('INVALID_TRANSITION', 'Customers can only cancel a PLACED order', 409);
      }
      throw new ApiError('FORBIDDEN', 'You cannot cancel this order', 403);
    }
  } else if (!isStaffForOwn && !isAdmin) {
    throw new ApiError('FORBIDDEN', 'Only restaurant staff or an admin can move an order forward', 403);
  }
  if (!(NEXT_BY_STATUS[order.status] || []).includes(target)) {
    throw new ApiError('INVALID_TRANSITION', `Cannot move from ${order.status} to ${target}`, 409);
  }

  order.status = target;
  order.statusHistory = [
    ...(order.statusHistory || []),
    { status: target, at: new Date().toISOString(), by: user.id },
  ];
  writeOrders(orders);
  return { order };
}

// ---- Admin/staff mocks (F08): edits mutate the in-memory mock catalogue for the session ----
function requireAdmin() {
  const user = requireUser();
  if (user.role !== 'admin') throw new ApiError('FORBIDDEN', 'Admins only', 403);
  return user;
}
function requireStaffFor(restaurantId, user) {
  if (user.role === 'admin') return;
  if (user.role === 'restaurant_staff' && user.restaurantId === restaurantId) return;
  throw new ApiError('FORBIDDEN', 'Staff may only manage their own restaurant', 403);
}
function normalizeCuisine(cuisine) {
  if (Array.isArray(cuisine)) return cuisine.map(String).map((s) => s.trim()).filter(Boolean);
  return String(cuisine || '').split(',').map((s) => s.trim()).filter(Boolean);
}

export async function createRestaurant(body) {
  await delay();
  requireAdmin();
  const restaurant = {
    id: `665f1a2b3c4d5e6f7a8b9f${String(Date.now()).slice(-4)}`,
    name: String(body.name || '').trim(),
    description: String(body.description || '').trim(),
    cuisine: normalizeCuisine(body.cuisine),
    address: String(body.address || '').trim(),
    image: String(body.image || '').trim(),
    rating: Number(body.rating ?? 0),
    reviewCount: 0,
    isOpen: body.isOpen !== false,
    minOrder: Number(body.minOrder ?? 9900),
  };
  RESTAURANTS.push(restaurant);
  return { restaurant };
}

export async function updateRestaurant(id, body) {
  await delay();
  const user = requireUser();
  requireStaffFor(id, user);
  const restaurant = RESTAURANTS.find((r) => r.id === id);
  if (!restaurant) throw new ApiError('NOT_FOUND', 'Restaurant not found', 404);
  for (const key of ['name', 'description', 'address', 'image']) {
    if (body[key] !== undefined) restaurant[key] = String(body[key]).trim();
  }
  if (body.cuisine !== undefined) restaurant.cuisine = normalizeCuisine(body.cuisine);
  if (body.rating !== undefined) restaurant.rating = Number(body.rating);
  if (body.minOrder !== undefined) restaurant.minOrder = Number(body.minOrder);
  if (body.isOpen !== undefined) restaurant.isOpen = Boolean(body.isOpen);
  return { restaurant };
}

export async function createFood(body) {
  await delay();
  const user = requireUser();
  requireStaffFor(body.restaurantId, user);
  const foodItem = {
    id: `665f1a2b3c4d5e6f7a8c${String(Date.now()).slice(-4)}`,
    restaurantId: body.restaurantId,
    name: String(body.name || '').trim(),
    description: String(body.description || '').trim(),
    category: String(body.category || '').trim(),
    price: Number(body.price),
    image: String(body.image || '').trim(),
    isVeg: Boolean(body.isVeg),
    isAvailable: body.isAvailable !== false,
  };
  FOODS.push(foodItem);
  return { food: foodItem };
}

export async function updateFood(id, body) {
  await delay();
  const user = requireUser();
  const foodItem = FOODS.find((f) => f.id === id);
  if (!foodItem) throw new ApiError('NOT_FOUND', 'Food not found', 404);
  requireStaffFor(foodItem.restaurantId, user);
  for (const key of ['name', 'description', 'category', 'image']) {
    if (body[key] !== undefined) foodItem[key] = String(body[key]).trim();
  }
  if (body.restaurantId !== undefined) {
    requireStaffFor(body.restaurantId, user);
    foodItem.restaurantId = body.restaurantId;
  }
  if (body.price !== undefined) foodItem.price = Number(body.price);
  if (body.isVeg !== undefined) foodItem.isVeg = Boolean(body.isVeg);
  if (body.isAvailable !== undefined) foodItem.isAvailable = Boolean(body.isAvailable);
  return { food: foodItem };
}

export async function deleteFood(id) {
  await delay();
  const user = requireUser();
  const foodItem = FOODS.find((f) => f.id === id);
  if (!foodItem) throw new ApiError('NOT_FOUND', 'Food not found', 404);
  requireStaffFor(foodItem.restaurantId, user);
  foodItem.isAvailable = false; // soft delete keeps past orders resolvable (docs/api.md)
  return { food: foodItem };
}

export async function listAdminOrders(params = {}) {
  await delay();
  requireAdmin();
  const items = readOrders().filter((o) => !params.status || o.status === params.status);
  items.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  return paginate(items, params);
}

export async function listRestaurantOrders(restaurantId, params = {}) {
  await delay();
  const user = requireUser();
  requireStaffFor(restaurantId, user);
  const items = readOrders().filter(
    (o) => o.restaurantId === restaurantId && (!params.status || o.status === params.status),
  );
  items.sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)));
  return paginate(items, params);
}
