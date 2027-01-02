const orderService = require('../services/orderService');
const userAdminService = require('../services/userAdminService');
const couponService = require('../services/couponService');

async function listAdminOrders(req, res, next) {
  try {
    const result = await orderService.listAdminOrders(req.validatedQuery);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

async function createUser(req, res, next) {
  try {
    const user = await userAdminService.createUser(req.body);
    return res.status(201).json({ user: userAdminService.serializeUser(user) });
  } catch (err) {
    return next(err);
  }
}

async function listUsers(req, res, next) {
  try {
    const result = await userAdminService.listUsers(req.validatedQuery);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

async function deleteUser(req, res, next) {
  try {
    const user = await userAdminService.deleteUser(req.user, req.validatedParams.id);
    return res.json({ user });
  } catch (err) {
    return next(err);
  }
}

async function updateUser(req, res, next) {
  try {
    const user = await userAdminService.updateUser(req.user, req.validatedParams.id, req.body);
    return res.json({ user: userAdminService.serializeUser(user) });
  } catch (err) {
    return next(err);
  }
}

async function createCoupon(req, res, next) {
  try {
    const coupon = await couponService.createCoupon(req.body);
    return res.status(201).json({ coupon: couponService.serializeCoupon(coupon) });
  } catch (err) {
    return next(err);
  }
}

async function listCoupons(req, res, next) {
  try {
    const result = await couponService.listCoupons(req.validatedQuery);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

async function updateCoupon(req, res, next) {
  try {
    const coupon = await couponService.updateCoupon(req.validatedParams.id, req.body);
    return res.json({ coupon: couponService.serializeCoupon(coupon) });
  } catch (err) {
    return next(err);
  }
}

async function deleteCoupon(req, res, next) {
  try {
    const coupon = await couponService.deleteCoupon(req.validatedParams.id);
    return res.json({ coupon });
  } catch (err) {
    return next(err);
  }
}

async function getAdminStats(req, res, next) {
  try {
    const result = await orderService.getAdminStats(req.validatedQuery);
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  listAdminOrders,
  getAdminStats,
  createUser,
  listUsers,
  deleteUser,
  updateUser,
  createCoupon,
  listCoupons,
  updateCoupon,
  deleteCoupon,
};
