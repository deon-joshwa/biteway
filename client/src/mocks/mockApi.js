import { FOODS, RESTAURANTS } from './mockData.js';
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
