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
