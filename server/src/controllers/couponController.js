const couponService = require('../services/couponService');
const orderService = require('../services/orderService');

async function validateCoupon(req, res, next) {
  try {
    const { restaurantId, items, code } = req.body;
    const { pricing, coupon } = await orderService.resolveCart(restaurantId, items, code);
    return res.json({
      coupon: couponService.serializeCoupon(coupon),
      discount: pricing.discount,
      subtotal: pricing.subtotal,
      total: pricing.total,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = { validateCoupon };
