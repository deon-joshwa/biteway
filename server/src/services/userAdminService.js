const bcrypt = require('bcrypt');
const env = require('../config/env');
const User = require('../models/User');
const Restaurant = require('../models/Restaurant');
const { serializeUser } = require('./authService');
const { ApiError } = require('../middleware/errorHandler');

/**
 * Admin-only account management (creating staff/admin logins from the
 * Admin board). Public registration always creates customers; these
 * functions are the supported way to provision privileged accounts.
 */
async function createUser({ name, email, password, phone, role, restaurantId }) {
  const existing = await User.findOne({ email });
  if (existing) {
    throw new ApiError(409, 'EMAIL_TAKEN', 'A user with this email already exists.');
  }

  let linkedRestaurantId = null;
  if (role === 'restaurant_staff') {
    const restaurant = await Restaurant.findById(restaurantId);
    if (!restaurant) {
      throw new ApiError(404, 'NOT_FOUND', 'Restaurant not found.');
    }
    linkedRestaurantId = restaurant._id;
  }

  const passwordHash = await bcrypt.hash(password, env.bcryptCost);
  const user = await User.create({
    name,
    email,
    passwordHash,
    phone,
    role,
    restaurantId: linkedRestaurantId,
    addresses: [],
  });
  return user;
}

async function listUsers({ role, page, limit }) {
  const filter = {};
  if (role) {
    filter.role = role;
  } else {
    filter.role = { $in: ['restaurant_staff', 'admin'] };
  }
  const [docs, total] = await Promise.all([
    User.find(filter).sort({ name: 1 }).skip((page - 1) * limit).limit(limit).lean(),
    User.countDocuments(filter),
  ]);
  return { data: docs.map(serializeUser), page, limit, total };
}

async function deleteUser(actor, userId) {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'NOT_FOUND', 'User not found.');
  }
  if (String(user._id) === String(actor._id)) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Validation failed.', [
      'You cannot delete your own account.',
    ]);
  }
  if (user.role === 'customer') {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Validation failed.', [
      'This endpoint manages staff/admin accounts only.',
    ]);
  }
  const snapshot = serializeUser(user);
  await user.deleteOne();
  return snapshot;
}

module.exports = { createUser, listUsers, deleteUser, serializeUser };
