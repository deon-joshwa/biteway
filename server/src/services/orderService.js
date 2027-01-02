const mongoose = require('mongoose');
const Restaurant = require('../models/Restaurant');
const Food = require('../models/Food');
const Order = require('../models/Order');
const User = require('../models/User');
const env = require('../config/env');
const { calculatePricing } = require('./pricing');
const couponService = require('./couponService');
const { isGraphTransition, canTransition } = require('./orderStatus');
const { deliveryAddressFieldsSchema } = require('../validators/orderValidators');
const { ApiError } = require('../middleware/errorHandler');

/**
 * Runs the cart checks from docs/api.md in their specified order and
 * returns priced snapshot lines built from database prices.
 * Address/phone validation and the expectedTotal check are order-placement
 * steps (createOrder), so they are not part of resolveCart.
 */
async function resolveCart(restaurantId, items, couponCode = null) {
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
  const preliminary = calculatePricing(snapshotLines);

  if (preliminary.subtotal < restaurant.minOrder) {
    throw new ApiError(
      409,
      'BELOW_MINIMUM_ORDER',
      'Subtotal is below the restaurant minimum order.',
      [`Minimum order is ${restaurant.minOrder} paise.`]
    );
  }

  let coupon = null;
  if (couponCode) {
    coupon = await couponService.resolveCoupon(couponCode, preliminary.subtotal, restaurant._id);
  }
  const pricing = calculatePricing(snapshotLines, env.money, coupon);

  return { restaurant, pricing, coupon };
}

async function buildQuote(restaurantId, items, couponCode = null) {
  const { pricing, coupon } = await resolveCart(restaurantId, items, couponCode);
  return {
    subtotal: pricing.subtotal,
    deliveryFee: pricing.deliveryFee,
    tax: pricing.tax,
    discount: pricing.discount,
    total: pricing.total,
    lines: pricing.lines,
    couponCode: coupon ? coupon.code : null,
  };
}

function serializeOrder(doc) {
  const plain = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  return {
    // getOrderForUser returns an already-serialized plain object (with `id`
    // and restaurantName attached) that controllers serialize again.
    id: String(plain._id || plain.id || ''),
    orderNumber: plain.orderNumber,
    userId: String(plain.userId),
    restaurantId: String(plain.restaurantId),
    restaurantName: plain.restaurantName || '',
    items: (plain.items || []).map((item) => ({
      foodId: String(item.foodId),
      name: item.name,
      unitPrice: item.unitPrice,
      quantity: item.quantity,
      lineTotal: item.lineTotal,
    })),
    deliveryAddress: {
      label: plain.deliveryAddress.label || '',
      line: plain.deliveryAddress.line,
      city: plain.deliveryAddress.city,
      pincode: plain.deliveryAddress.pincode,
    },
    contactPhone: plain.contactPhone,
    instructions: plain.instructions || '',
    paymentMethod: plain.paymentMethod,
    subtotal: plain.subtotal,
    deliveryFee: plain.deliveryFee,
    tax: plain.tax,
    discount: plain.discount,
    couponCode: plain.couponCode || '',
    total: plain.total,
    status: plain.status,
    statusHistory: (plain.statusHistory || []).map((entry) => ({
      status: entry.status,
      at: entry.at instanceof Date ? entry.at.toISOString() : entry.at,
      by: String(entry.by),
      reason: entry.reason || '',
    })),
    createdAt: plain.createdAt instanceof Date ? plain.createdAt.toISOString() : plain.createdAt,
  };
}

async function nextOrderNumber() {
  const now = new Date();
  const pad = (value, length) => String(value).padStart(length, '0');
  const datePart = `${pad(now.getFullYear() % 100, 2)}${pad(now.getMonth() + 1, 2)}${pad(now.getDate(), 2)}`;
  const sequence = (await Order.countDocuments()) + 1;
  return `BW-${datePart}-${pad(sequence, 4)}`;
}

async function createOrder(user, payload) {
  const { restaurant, pricing, coupon } = await resolveCart(
    payload.restaurantId,
    payload.items,
    payload.couponCode || null
  );

  const details = [];
  const parsedAddress = deliveryAddressFieldsSchema.safeParse(payload.deliveryAddress);
  if (!parsedAddress.success) {
    for (const issue of parsedAddress.error.issues) {
      details.push(`deliveryAddress.${issue.path.join('.')}: ${issue.message}`);
    }
  }
  if (!/^[6-9]\d{9}$/.test(String(payload.contactPhone || ''))) {
    details.push('contactPhone: phone must be a 10-digit Indian mobile number.');
  }
  if (details.length > 0) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Invalid delivery address or contact phone.', details);
  }

  if (!Number.isInteger(payload.expectedTotal)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Validation failed.', [
      'expectedTotal: must be an integer amount in paise.',
    ]);
  }
  if (payload.expectedTotal !== pricing.total) {
    throw new ApiError(409, 'PRICE_CHANGED', 'Prices have changed. Review the new total and confirm.', {
      newTotal: pricing.total,
    });
  }

  const orderFields = {
    userId: user._id,
    restaurantId: restaurant._id,
    restaurantName: restaurant.name,
    items: pricing.lines,
    deliveryAddress: parsedAddress.data,
    contactPhone: payload.contactPhone,
    instructions: payload.instructions || '',
    paymentMethod: 'COD',
    subtotal: pricing.subtotal,
    deliveryFee: pricing.deliveryFee,
    tax: pricing.tax,
    discount: pricing.discount,
    couponCode: coupon ? coupon.code : '',
    total: pricing.total,
    status: 'PLACED',
    statusHistory: [{ status: 'PLACED', at: new Date(), by: user._id }],
  };

  let lastError = null;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    try {
      return await Order.create({ ...orderFields, orderNumber: await nextOrderNumber() });
    } catch (err) {
      if (!err || err.code !== 11000) throw err;
      lastError = err;
    }
  }
  throw lastError;
}

function assertCanViewOrder(user, order) {
  if (user.role === 'admin') return;
  if (user.role === 'customer' && String(order.userId) === String(user._id)) return;
  if (
    user.role === 'restaurant_staff' &&
    user.restaurantId &&
    String(order.restaurantId) === String(user.restaurantId)
  ) {
    return;
  }
  throw new ApiError(403, 'FORBIDDEN', 'You do not have permission to view this order.');
}

// Batch-lookup restaurant names so every order payload carries a real
// restaurantName (direct loads/refreshes must not fall back to "Restaurant").
// Batch-lookup both restaurant and customer names for order payloads.
async function serializeOrders(docs) {
  const restIds = [...new Set(docs.map((d) => String(d.restaurantId)))];
  const userIds = [...new Set(docs.map((d) => String(d.userId)))];
  const [restaurants, users] = await Promise.all([
    Restaurant.find({ _id: { $in: restIds } }).select('name').lean(),
    User.find({ _id: { $in: userIds } }).select('name').lean(),
  ]);
  const restById = new Map(restaurants.map((r) => [String(r._id), r.name]));
  const userById = new Map(users.map((u) => [String(u._id), u.name]));
  return docs.map((d) => ({
    ...serializeOrder(d),
    restaurantName: restById.get(String(d.restaurantId)) || '',
    customerName: userById.get(String(d.userId)) || '',
  }));
}

async function getOrderForUser(user, orderId) {
  const order = await Order.findById(orderId);
  if (!order) {
    throw new ApiError(404, 'NOT_FOUND', 'Order not found.');
  }
  assertCanViewOrder(user, order);
  const restaurant = await Restaurant.findById(order.restaurantId).select('name').lean();
  return { ...serializeOrder(order), restaurantName: restaurant?.name || '' };
}

async function listMyOrders(user, { page, limit, status }) {
  const filter = { userId: user._id };
  if (status) filter.status = status;
  const [docs, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Order.countDocuments(filter),
  ]);
  return { data: await serializeOrders(docs), page, limit, total };
}

async function transitionOrder(user, orderId, targetStatus, reason = '') {
  const order = await Order.findById(orderId);
  if (!order) {
    throw new ApiError(404, 'NOT_FOUND', 'Order not found.');
  }

  if (user.role === 'customer' && String(order.userId) !== String(user._id)) {
    throw new ApiError(403, 'FORBIDDEN', 'You do not have permission to change this order.');
  }
  if (
    user.role === 'restaurant_staff' &&
    (!user.restaurantId || String(order.restaurantId) !== String(user.restaurantId))
  ) {
    throw new ApiError(403, 'FORBIDDEN', 'You do not have permission to change this order.');
  }

  if (!isGraphTransition(order.status, targetStatus)) {
    throw new ApiError(
      409,
      'INVALID_TRANSITION',
      `Cannot move an order from ${order.status} to ${targetStatus}.`
    );
  }
  if (!canTransition(order.status, targetStatus, user.role)) {
    throw new ApiError(403, 'FORBIDDEN', 'Your role cannot perform this transition.');
  }

  order.status = targetStatus;
  order.statusHistory.push({ status: targetStatus, at: new Date(), by: user._id, reason });
  await order.save();
  return order;
}

async function listRestaurantOrders(user, restaurantId, { status, page, limit }) {
  if (user.role === 'restaurant_staff' && String(user.restaurantId) !== String(restaurantId)) {
    throw new ApiError(403, 'FORBIDDEN', 'You do not have permission to view these orders.');
  }
  if (user.role === 'admin') {
    const restaurant = await Restaurant.findById(restaurantId);
    if (!restaurant) {
      throw new ApiError(404, 'NOT_FOUND', 'Restaurant not found.');
    }
  }

  const filter = { restaurantId };
  if (status) filter.status = status;
  const [docs, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Order.countDocuments(filter),
  ]);
  return { data: await serializeOrders(docs), page, limit, total };
}

async function listAdminOrders({ status, restaurantId, q, from, to, page, limit }) {
  const filter = {};
  if (status) filter.status = status;
  if (restaurantId) filter.restaurantId = restaurantId;
  if (q) filter.orderNumber = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  if (from || to) {
    filter.createdAt = {};
    if (from) filter.createdAt.$gte = from;
    if (to) filter.createdAt.$lte = to;
  }
  const [docs, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Order.countDocuments(filter),
  ]);
  return { data: await serializeOrders(docs), page, limit, total };
}

// "Today" for the admin board is the current calendar day in India (IST),
// not UTC: an order at 00:30 IST belongs to that IST day even though it is
// still the previous UTC day. Returns the [start, end) UTC instants bounding
// the IST day containing `now`.
function istDayRange(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(now);
  const get = (type) => Number(parts.find((p) => p.type === type).value);
  const startMs = Date.UTC(get('year'), get('month') - 1, get('day')) - (5 * 60 + 30) * 60 * 1000;
  return { start: new Date(startMs), end: new Date(startMs + 24 * 60 * 60 * 1000) };
}

async function getAdminStats({ from, to }) {
  const rangeFilter = {};
  if (from || to) {
    rangeFilter.createdAt = {};
    if (from) rangeFilter.createdAt.$gte = from;
    if (to) rangeFilter.createdAt.$lte = to;
  }
  const select = 'status total restaurantId';
  const { start: istStart, end: istEnd } = istDayRange();
  const [rangeOrders, todayOrders] = await Promise.all([
    Order.find(rangeFilter).select(select).lean(),
    Order.find({ createdAt: { $gte: istStart, $lt: istEnd } })
      .select(select)
      .lean(),
  ]);

  const byStatus = { PLACED: 0, CONFIRMED: 0, PREPARING: 0, OUT_FOR_DELIVERY: 0, DELIVERED: 0, CANCELLED: 0 };
  const deliveredInRange = rangeOrders.filter((o) => o.status === 'DELIVERED');
  const revenuePaise = deliveredInRange.reduce((sum, o) => sum + o.total, 0);
  for (const o of rangeOrders) {
    if (byStatus[o.status] !== undefined) byStatus[o.status] += 1;
  }

  const byRestaurant = new Map();
  for (const o of rangeOrders) {
    const key = String(o.restaurantId);
    if (!byRestaurant.has(key)) byRestaurant.set(key, { restaurantId: key, orders: 0, deliveredOrders: 0, revenuePaise: 0 });
    const entry = byRestaurant.get(key);
    entry.orders += 1;
    if (o.status === 'DELIVERED') {
      entry.deliveredOrders += 1;
      entry.revenuePaise += o.total;
    }
  }
  const top = [...byRestaurant.values()]
    .sort((a, b) => b.revenuePaise - a.revenuePaise || b.orders - a.orders)
    .slice(0, 5);
  const restaurants = top.length
    ? await Restaurant.find({ _id: { $in: top.map((t) => t.restaurantId) } }).select('name').lean()
    : [];
  const nameById = new Map(restaurants.map((r) => [String(r._id), r.name]));

  return {
    range: {
      from: from ? from.toISOString() : null,
      to: to ? to.toISOString() : null,
    },
    totals: {
      orders: rangeOrders.length,
      revenuePaise,
      avgOrderValuePaise: deliveredInRange.length ? Math.round(revenuePaise / deliveredInRange.length) : 0,
    },
    today: {
      orders: todayOrders.length,
      revenuePaise: todayOrders.filter((o) => o.status === 'DELIVERED').reduce((s, o) => s + o.total, 0),
    },
    byStatus,
    topRestaurants: top.map((t) => ({ ...t, name: nameById.get(t.restaurantId) || 'Restaurant' })),
  };
}

module.exports = {
  resolveCart,
  buildQuote,
  serializeOrder,
  createOrder,
  getOrderForUser,
  listMyOrders,
  transitionOrder,
  listRestaurantOrders,
  listAdminOrders,
  getAdminStats,
  istDayRange,
};
