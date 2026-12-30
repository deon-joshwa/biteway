const mongoose = require('mongoose');
const Restaurant = require('../models/Restaurant');
const Food = require('../models/Food');
const { calculatePricing } = require('./pricing');
const { ApiError } = require('../middleware/errorHandler');

/**
 * Runs the cart checks from docs/api.md in their specified order and
 * returns priced snapshot lines built from database prices.
 * Address/phone validation and the expectedTotal check are order-placement
 * steps (createOrder), so they are not part of resolveCart.
 */
async function resolveCart(restaurantId, items) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new ApiError(400, 'CART_EMPTY', 'Cart is empty.');
  }
  if (items.length > 30) {
    throw new ApiError(400, 'CART_TOO_LARGE', 'Cart has more than 30 line items.');
  }

  const requestedRestaurantId = String(restaurantId);
  const foodIds = items.map((item) => String(item.foodId));
  const invalidIds = foodIds.filter((id) => !mongoose.isValidObjectId(id));
  const foods = invalidIds.length === 0
    ? await Food.find({ _id: { $in: foodIds } }).lean()
    : await Food.find({ _id: { $in: foodIds.filter((id) => mongoose.isValidObjectId(id)) } }).lean();
  const foodById = new Map(foods.map((food) => [String(food._id), food]));

  const missingIds = [...new Set(foodIds.filter((id) => !foodById.has(id)))];
  if (missingIds.length > 0) {
    throw new ApiError(404, 'FOOD_NOT_FOUND', 'One or more items were not found.', missingIds);
  }

  const itemFoods = items.map((item) => foodById.get(String(item.foodId)));
  if (itemFoods.some((food) => String(food.restaurantId) !== requestedRestaurantId)) {
    throw new ApiError(409, 'MIXED_RESTAURANTS', 'Items belong to more than one restaurant.');
  }

  const restaurant = mongoose.isValidObjectId(requestedRestaurantId)
    ? await Restaurant.findById(requestedRestaurantId)
    : null;
  if (!restaurant) {
    throw new ApiError(404, 'NOT_FOUND', 'Restaurant not found.');
  }
  if (!restaurant.isOpen) {
    throw new ApiError(409, 'RESTAURANT_CLOSED', 'Restaurant is currently closed.');
  }

  const unavailableNames = [
    ...new Set(itemFoods.filter((food) => !food.isAvailable).map((food) => food.name)),
  ];
  if (unavailableNames.length > 0) {
    throw new ApiError(409, 'ITEM_UNAVAILABLE', 'Some items are no longer available.', unavailableNames);
  }

  if (items.some((item) => !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 10)) {
    throw new ApiError(400, 'INVALID_QUANTITY', 'Quantities must be integers between 1 and 10.');
  }

  const snapshotLines = items.map((item, index) => ({
    foodId: String(itemFoods[index]._id),
    name: itemFoods[index].name,
    unitPrice: itemFoods[index].price,
    quantity: item.quantity,
  }));
  const pricing = calculatePricing(snapshotLines);

  if (pricing.subtotal < restaurant.minOrder) {
    throw new ApiError(
      409,
      'BELOW_MINIMUM_ORDER',
      'Subtotal is below the restaurant minimum order.',
      [`Minimum order is ${restaurant.minOrder} paise.`]
    );
  }

  return { restaurant, pricing };
}

async function buildQuote(restaurantId, items) {
  const { pricing } = await resolveCart(restaurantId, items);
  return {
    subtotal: pricing.subtotal,
    deliveryFee: pricing.deliveryFee,
    tax: pricing.tax,
    discount: pricing.discount,
    total: pricing.total,
    lines: pricing.lines,
  };
}

module.exports = { resolveCart, buildQuote };
