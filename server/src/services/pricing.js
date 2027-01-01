const env = require('../config/env');

/**
 * Server-side pricing in integer paise. The client is never trusted for
 * prices or totals; every amount here is derived from database prices.
 * Tax is rounded to the nearest paisa using integer arithmetic only:
 * floor((subtotal * taxPercent + 50) / 100) for a percent-based tax.
 */
function calculateDiscount(subtotal, coupon) {
  if (!coupon) return 0;
  let discount =
    coupon.discountType === 'percent'
      ? Math.floor((subtotal * coupon.discountValue) / 100)
      : coupon.discountValue;
  if (coupon.maxDiscountPaise !== null && coupon.maxDiscountPaise !== undefined) {
    discount = Math.min(discount, coupon.maxDiscountPaise);
  }
  return Math.min(discount, subtotal);
}

function calculatePricing(lines, moneyConfig = env.money, coupon = null) {
  const pricedLines = lines.map((line) => ({
    foodId: String(line.foodId),
    name: line.name,
    unitPrice: line.unitPrice,
    quantity: line.quantity,
    lineTotal: line.unitPrice * line.quantity,
  }));

  const subtotal = pricedLines.reduce((sum, line) => sum + line.lineTotal, 0);
  const discount = calculateDiscount(subtotal, coupon);
  const discountedSubtotal = subtotal - discount;
  const deliveryFee =
    discountedSubtotal >= moneyConfig.freeDeliveryThresholdPaise ? 0 : moneyConfig.deliveryFeePaise;
  const tax = Math.floor((discountedSubtotal * moneyConfig.taxPercent + 50) / 100);
  const total = discountedSubtotal + deliveryFee + tax;

  return { subtotal, deliveryFee, tax, discount, total, lines: pricedLines };
}

module.exports = { calculatePricing, calculateDiscount };
