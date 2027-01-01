const env = require('../config/env');
const authService = require('../services/authService');

const DAY_MS = 24 * 60 * 60 * 1000;

async function register(req, res, next) {
  try {
    const user = await authService.registerUser(req.body);
    res.cookie(env.cookieName, authService.signToken(user), authService.cookieOptions(DAY_MS));
    return res.status(201).json({ user: authService.serializeUser(user) });
  } catch (err) {
    return next(err);
  }
}

async function login(req, res, next) {
  try {
    const user = await authService.loginUser(req.body);
    res.cookie(env.cookieName, authService.signToken(user), authService.cookieOptions(DAY_MS));
    return res.json({ user: authService.serializeUser(user) });
  } catch (err) {
    return next(err);
  }
}

async function logout(req, res, next) {
  try {
    res.cookie(env.cookieName, '', authService.cookieOptions(0));
    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
}

async function me(req, res, next) {
  try {
    if (!req.user) {
      return res.json({ user: null });
    }
    return res.json({ user: authService.serializeUser(req.user) });
  } catch (err) {
    return next(err);
  }
}

async function updateMe(req, res, next) {
  try {
    const user = await authService.updateProfile(req.user._id, req.body);
    return res.json({ user: authService.serializeUser(user) });
  } catch (err) {
    return next(err);
  }
}

async function changePassword(req, res, next) {
  try {
    const user = await authService.changePassword(req.user._id, req.body);
    return res.json({ user: authService.serializeUser(user) });
  } catch (err) {
    return next(err);
  }
}

async function addAddress(req, res, next) {
  try {
    const user = await authService.addAddress(req.user._id, req.body);
    return res.status(201).json({ user: authService.serializeUser(user) });
  } catch (err) {
    return next(err);
  }
}

async function deleteAddress(req, res, next) {
  try {
    const user = await authService.deleteAddress(req.user._id, req.validatedParams.addressId);
    return res.json({ user: authService.serializeUser(user) });
  } catch (err) {
    return next(err);
  }
}

module.exports = { register, login, logout, me, updateMe, changePassword, addAddress, deleteAddress };
