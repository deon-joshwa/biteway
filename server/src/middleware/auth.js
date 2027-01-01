const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const { ApiError } = require('./errorHandler');

async function auth(req, res, next) {
  try {
    const token = req.cookies ? req.cookies[env.cookieName] : null;
    if (!token) {
      throw new ApiError(401, 'UNAUTHENTICATED', 'Authentication required.');
    }
    let payload;
    try {
      payload = jwt.verify(token, env.jwtSecret);
    } catch {
      throw new ApiError(401, 'UNAUTHENTICATED', 'Invalid or expired authentication token.');
    }
    const user = await User.findById(payload.sub);
    if (!user) {
      throw new ApiError(401, 'UNAUTHENTICATED', 'Invalid or expired authentication token.');
    }
    req.user = user;
    return next();
  } catch (err) {
    return next(err);
  }
}

async function optionalAuth(req, res, next) {
  try {
    const token = req.cookies ? req.cookies[env.cookieName] : null;
    if (!token) {
      req.user = null;
      return next();
    }
    let payload;
    try {
      payload = jwt.verify(token, env.jwtSecret);
    } catch {
      req.user = null;
      return next();
    }
    const user = await User.findById(payload.sub);
    req.user = user || null;
    return next();
  } catch {
    // Never throw on optional auth - just continue with null user
    req.user = null;
    return next();
  }
}

module.exports = { auth, optionalAuth };
