const env = require('../config/env');

/**
 * Server-side pricing in integer paise. The client is never trusted for
 * prices or totals; every amount here is derived from database prices.
 * Tax is rounded to the nearest paisa using integer arithmetic only:
 * floor((subtotal * taxPercent + 50) / 100) for a percent-based tax.
 */
function calculatePricing(lines, moneyConfig = env.money) {
  const pricedLines = lines.map((line) => ({
    foodId: String(line.foodId),
    name: line.name,
    unitPrice: line.unitPrice,
    quantity: line.quantity,
    lineTotal: line.unitPrice * line.quantity,
  }));

  const subtotal = pricedLines.reduce((sum, line) => sum + line.lineTotal, 0);
  const deliveryFee =
    subtotal >= moneyConfig.freeDeliveryThresholdPaise ? 0 : moneyConfig.deliveryFeePaise;
  const tax = Math.floor((subtotal * moneyConfig.taxPercent + 50) / 100);
  const discount = 0;
  const total = subtotal + deliveryFee + tax - discount;

  return { subtotal, deliveryFee, tax, discount, total, lines: pricedLines };
}

module.exports = { calculatePricing };
