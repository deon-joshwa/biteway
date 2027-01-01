const Restaurant = require('../models/Restaurant');
const Food = require('../models/Food');
const { ApiError } = require('../middleware/errorHandler');

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function exactCaseInsensitive(value) {
  return new RegExp(`^${escapeRegExp(value)}$`, 'i');
}

function serializeRestaurant(doc) {
  const plain = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  return {
    id: String(plain._id),
    name: plain.name,
    description: plain.description,
    cuisine: plain.cuisine,
    address: plain.address,
    image: plain.image,
    rating: plain.rating,
    reviewCount: plain.reviewCount,
    isOpen: plain.isOpen,
    minOrder: plain.minOrder,
    etaMinutes: plain.etaMinutes ?? 35,
    opensAt: plain.opensAt || '',
    closesAt: plain.closesAt || '',
  };
}

function serializeFood(doc) {
  const plain = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  return {
    id: String(plain._id),
    restaurantId: String(plain.restaurantId),
    name: plain.name,
    description: plain.description,
    category: plain.category,
    price: plain.price,
    image: plain.image,
    isVeg: plain.isVeg,
    isAvailable: plain.isAvailable,
  };
}

async function listRestaurants({ cuisine, minRating, q, page, limit }) {
  const filter = {};
  if (cuisine) filter.cuisine = exactCaseInsensitive(cuisine);
  if (minRating !== undefined) filter.rating = { $gte: minRating };
  if (q) {
    const pattern = new RegExp(escapeRegExp(q), 'i');
    filter.$or = [{ name: pattern }, { description: pattern }, { address: pattern }];
  }

  const [docs, total] = await Promise.all([
    Restaurant.find(filter).sort({ name: 1 }).skip((page - 1) * limit).limit(limit).lean(),
    Restaurant.countDocuments(filter),
  ]);

  return { data: docs.map(serializeRestaurant), page, limit, total };
}

async function getRestaurantById(id) {
  const restaurant = await Restaurant.findById(id);
  if (!restaurant) {
    throw new ApiError(404, 'NOT_FOUND', 'Restaurant not found.');
  }
  return restaurant;
}

async function listMenu(restaurantId, { category, veg, maxPrice }) {
  await getRestaurantById(restaurantId);

  const filter = { restaurantId };
  if (category) filter.category = exactCaseInsensitive(category);
  if (veg !== undefined) filter.isVeg = veg;
  if (maxPrice !== undefined) filter.price = { $lte: maxPrice };

  const docs = await Food.find(filter).sort({ name: 1 }).lean();
  return docs.map(serializeFood);
}

async function listFoods({ restaurantId, q, category, veg, minPrice, maxPrice, page, limit }) {
  const filter = {};
  if (restaurantId) filter.restaurantId = restaurantId;
  if (q) {
    const pattern = new RegExp(escapeRegExp(q), 'i');
    filter.$or = [{ name: pattern }, { description: pattern }];
  }
  if (category) filter.category = exactCaseInsensitive(category);
  if (veg !== undefined) filter.isVeg = veg;
  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.price = {};
    if (minPrice !== undefined) filter.price.$gte = minPrice;
    if (maxPrice !== undefined) filter.price.$lte = maxPrice;
  }

  const [docs, total] = await Promise.all([
    Food.find(filter).sort({ name: 1 }).skip((page - 1) * limit).limit(limit).lean(),
    Food.countDocuments(filter),
  ]);

  return { data: docs.map(serializeFood), page, limit, total };
}

function assertStaffOwnsRestaurant(user, restaurantId) {
  if (user.role === 'admin') return;
  if (
    user.role === 'restaurant_staff' &&
    user.restaurantId &&
    String(user.restaurantId) === String(restaurantId)
  ) {
    return;
  }
  throw new ApiError(403, 'FORBIDDEN', 'You do not have permission to manage this restaurant.');
}

async function createRestaurant(data) {
  return Restaurant.create(data);
}

async function updateRestaurant(user, id, data) {
  const restaurant = await getRestaurantById(id);
  assertStaffOwnsRestaurant(user, restaurant._id);
  Object.assign(restaurant, data);
  await restaurant.save();
  return restaurant;
}

async function createFood(user, data) {
  assertStaffOwnsRestaurant(user, data.restaurantId);
  const restaurant = await Restaurant.findById(data.restaurantId);
  if (!restaurant) {
    throw new ApiError(404, 'NOT_FOUND', 'Restaurant not found.');
  }
  return Food.create(data);
}

async function getFoodById(id) {
  const food = await Food.findById(id);
  if (!food) {
    throw new ApiError(404, 'FOOD_NOT_FOUND', 'Food not found.');
  }
  return food;
}

async function updateFood(user, id, data) {
  const food = await getFoodById(id);
  assertStaffOwnsRestaurant(user, food.restaurantId);
  if (data.restaurantId !== undefined) {
    assertStaffOwnsRestaurant(user, data.restaurantId);
    const restaurant = await Restaurant.findById(data.restaurantId);
    if (!restaurant) {
      throw new ApiError(404, 'NOT_FOUND', 'Restaurant not found.');
    }
  }
  Object.assign(food, data);
  await food.save();
  return food;
}

async function deleteFood(user, id) {
  const food = await getFoodById(id);
  assertStaffOwnsRestaurant(user, food.restaurantId);
  food.isAvailable = false;
  await food.save();
  return food;
}

module.exports = {
  escapeRegExp,
  exactCaseInsensitive,
  serializeRestaurant,
  serializeFood,
  listRestaurants,
  getRestaurantById,
  listMenu,
  listFoods,
  createRestaurant,
  updateRestaurant,
  createFood,
  updateFood,
  deleteFood,
};
