const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const { ApiError } = require('../middleware/errorHandler');

function serializeUser(doc) {
  const plain = typeof doc.toObject === 'function' ? doc.toObject() : doc;
  return {
    id: String(plain._id),
    name: plain.name,
    email: plain.email,
    phone: plain.phone,
    role: plain.role,
    restaurantId: plain.restaurantId ? String(plain.restaurantId) : null,
    addresses: (plain.addresses || []).map((address) => ({
      id: String(address._id),
      label: address.label,
      line: address.line,
      city: address.city,
      pincode: address.pincode,
    })),
  };
}

function signToken(user) {
  return jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
      restaurantId: user.restaurantId ? String(user.restaurantId) : null,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

function cookieOptions(maxAge) {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.nodeEnv === 'production',
    path: '/',
    maxAge,
  };
}

async function registerUser({ name, email, password, phone }) {
  const existing = await User.findOne({ email });
  if (existing) {
    throw new ApiError(409, 'EMAIL_TAKEN', 'A user with this email already exists.');
  }
  const passwordHash = await bcrypt.hash(password, env.bcryptCost);
  const user = await User.create({
    name,
    email,
    passwordHash,
    phone,
    role: 'customer',
    restaurantId: null,
    addresses: [],
  });
  return user;
}

async function loginUser({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');
  const invalid = () => new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid email or password.');
  if (!user) {
    throw invalid();
  }
  const matches = await bcrypt.compare(password, user.passwordHash);
  if (!matches) {
    throw invalid();
  }
  return user;
}

async function updateProfile(userId, { name, phone }) {
  const update = {};
  if (name !== undefined) update.name = name;
  if (phone !== undefined) update.phone = phone;
  const user = await User.findByIdAndUpdate(userId, update, {
    new: true,
    runValidators: true,
  });
  if (!user) {
    throw new ApiError(404, 'NOT_FOUND', 'User not found.');
  }
  return user;
}

async function changePassword(userId, { currentPassword, newPassword }) {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user) {
    throw new ApiError(404, 'NOT_FOUND', 'User not found.');
  }
  const matches = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!matches) {
    throw new ApiError(401, 'INVALID_CREDENTIALS', 'Current password is incorrect.');
  }
  const sameAsCurrent = await bcrypt.compare(newPassword, user.passwordHash);
  if (sameAsCurrent) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Validation failed.', [
      'newPassword: must be different from the current password.',
    ]);
  }
  user.passwordHash = await bcrypt.hash(newPassword, env.bcryptCost);
  await user.save();
  return user;
}

async function addAddress(userId, address) {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'NOT_FOUND', 'User not found.');
  }
  if (user.addresses.length >= 5) {
    throw new ApiError(400, 'VALIDATION_ERROR', 'Validation failed.', [
      'addresses: Maximum of 5 saved addresses reached.',
    ]);
  }
  user.addresses.push(address);
  await user.save();
  return user;
}

async function deleteAddress(userId, addressId) {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'NOT_FOUND', 'User not found.');
  }
  const index = user.addresses.findIndex((a) => String(a._id) === String(addressId));
  if (index === -1) {
    throw new ApiError(404, 'NOT_FOUND', 'Address not found.');
  }
  user.addresses.splice(index, 1);
  await user.save();
  return user;
}

module.exports = {
  serializeUser,
  signToken,
  cookieOptions,
  registerUser,
  loginUser,
  updateProfile,
  changePassword,
  addAddress,
  deleteAddress,
};
