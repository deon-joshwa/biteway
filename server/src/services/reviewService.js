const Review = require('../models/Review');
const Order = require('../models/Order');
const Restaurant = require('../models/Restaurant');
const User = require('../models/User');
const { ApiError } = require('../middleware/errorHandler');

function serializeReview(doc, userNameById = new Map()) {
  const plain = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  return {
    id: String(plain._id),
    restaurantId: String(plain.restaurantId),
    orderId: String(plain.orderId),
    rating: plain.rating,
    comment: plain.comment || '',
    user: {
      id: String(plain.userId),
      name: userNameById.get(String(plain.userId)) || 'Customer',
    },
    createdAt: plain.createdAt instanceof Date ? plain.createdAt.toISOString() : plain.createdAt,
  };
}

async function recalculateRestaurantRating(restaurantId) {
  const stats = await Review.aggregate([
    { $match: { restaurantId: restaurantId } },
    { $group: { _id: null, average: { $avg: '$rating' }, count: { $sum: 1 } } },
  ]);
  const { average = 0, count = 0 } = stats[0] || {};
  await Restaurant.findByIdAndUpdate(restaurantId, {
    rating: Math.round(average * 10) / 10,
    reviewCount: count,
  });
}

async function createReview(user, { restaurantId, orderId, rating, comment }) {
  const order = await Order.findById(orderId);
  if (!order) {
    throw new ApiError(404, 'NOT_FOUND', 'Order not found.');
  }
  if (String(order.userId) !== String(user._id)) {
    throw new ApiError(403, 'FORBIDDEN', 'You can only review your own orders.');
  }
  if (String(order.restaurantId) !== String(restaurantId)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Validation failed.', [
      'restaurantId: does not match the order restaurant.',
    ]);
  }
  if (order.status !== 'DELIVERED') {
    throw new ApiError(409, 'ORDER_NOT_DELIVERED', 'Only delivered orders can be reviewed.');
  }
  const existing = await Review.findOne({ orderId: order._id });
  if (existing) {
    throw new ApiError(409, 'REVIEW_ALREADY_EXISTS', 'This order has already been reviewed.');
  }

  const review = await Review.create({
    userId: user._id,
    restaurantId: order.restaurantId,
    orderId: order._id,
    rating,
    comment: comment || '',
  });
  await recalculateRestaurantRating(order.restaurantId);
  return review;
}

async function listReviewsForRestaurant(restaurantId, { page, limit }) {
  const restaurant = await Restaurant.findById(restaurantId);
  if (!restaurant) {
    throw new ApiError(404, 'NOT_FOUND', 'Restaurant not found.');
  }
  const filter = { restaurantId: restaurant._id };
  const [docs, total] = await Promise.all([
    Review.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(),
    Review.countDocuments(filter),
  ]);
  const userIds = [...new Set(docs.map((d) => String(d.userId)))];
  const users = await User.find({ _id: { $in: userIds } }).select('name').lean();
  const nameById = new Map(users.map((u) => [String(u._id), u.name]));
  return { data: docs.map((d) => serializeReview(d, nameById)), page, limit, total };
}

module.exports = { createReview, listReviewsForRestaurant, serializeReview };
