const { calculatePricing } = require('../../src/services/pricing');

const line = (unitPrice, quantity) => ({ foodId: 'food1', name: 'Item', unitPrice, quantity });

describe('calculatePricing', () => {
  it('computes line totals, subtotal, delivery fee, tax and total in paise', () => {
    const result = calculatePricing([line(6000, 2)]);
    expect(result.lines[0].lineTotal).toBe(12000);
    expect(result.subtotal).toBe(12000);
    expect(result.deliveryFee).toBe(4000);
    expect(result.tax).toBe(600);
    expect(result.discount).toBe(0);
    expect(result.total).toBe(16600);
  });

  it('charges the delivery fee just below the free-delivery threshold', () => {
    const result = calculatePricing([line(49800, 1)]);
    expect(result.deliveryFee).toBe(4000);
  });

  it('gives free delivery at exactly the threshold', () => {
    const result = calculatePricing([line(49900, 1)]);
    expect(result.deliveryFee).toBe(0);
    expect(result.tax).toBe(2495);
    expect(result.total).toBe(52395);
  });

  it('rounds tax to the nearest paisa (half up) with integer arithmetic', () => {
    expect(calculatePricing([line(10, 1)]).tax).toBe(1); // 0.5 -> 1
    expect(calculatePricing([line(30, 1)]).tax).toBe(2); // 1.5 -> 2
    expect(calculatePricing([line(29, 1)]).tax).toBe(1); // 1.45 -> 1
    expect(calculatePricing([line(31, 1)]).tax).toBe(2); // 1.55 -> 2
  });

  it('applies a percent coupon before tax and delivery-fee threshold', () => {
    const coupon = { discountType: 'percent', discountValue: 10, maxDiscountPaise: null };
    const result = calculatePricing([line(6000, 2)], undefined, coupon);
    expect(result.discount).toBe(1200);
    expect(result.deliveryFee).toBe(4000);
    expect(result.tax).toBe(540); // 5% of discounted 10800
    expect(result.total).toBe(15340);
  });

  it('caps a percent coupon at maxDiscountPaise', () => {
    const coupon = { discountType: 'percent', discountValue: 50, maxDiscountPaise: 3000 };
    const result = calculatePricing([line(10000, 1)], undefined, coupon);
    expect(result.discount).toBe(3000);
    expect(result.tax).toBe(350);
    expect(result.total).toBe(11350);
  });

  it('never discounts more than the subtotal (flat coupon)', () => {
    const coupon = { discountType: 'flat', discountValue: 5000, maxDiscountPaise: null };
    const result = calculatePricing([line(3000, 1)], undefined, coupon);
    expect(result.discount).toBe(3000);
    expect(result.tax).toBe(0);
    expect(result.total).toBe(4000); // delivery fee only
  });

  it('honours config overrides instead of hard-coded values', () => {
    const money = {
      deliveryFeePaise: 5000,
      freeDeliveryThresholdPaise: 10000,
      taxPercent: 10,
      minOrderPaise: 100,
    };
    const result = calculatePricing([line(10000, 1)], money);
    expect(result.deliveryFee).toBe(0);
    expect(result.tax).toBe(1000);
    expect(result.total).toBe(11000);
  });
});
