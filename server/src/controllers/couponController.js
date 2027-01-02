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

async function listValidCoupons(req, res, _next) {
  try {
    const { restaurantId, subtotal } = req.query;
    if (!restaurantId || !subtotal) {
      return res.json({ coupons: [] });
    }
    const coupons = await couponService.getValidCouponsForCheckout(restaurantId, Number(subtotal));
    return res.json({ coupons });
  } catch {
    return res.json({ coupons: [] }); // Fail gracefully
  }
}

module.exports = { validateCoupon, listValidCoupons };
