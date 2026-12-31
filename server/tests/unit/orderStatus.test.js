const {
  allowedNextStatuses,
  canTransition,
  isGraphTransition,
} = require('../../src/services/orderStatus');

describe('allowedNextStatuses', () => {
  it('gives staff forward steps plus cancel from PLACED and CONFIRMED only', () => {
    expect(allowedNextStatuses('PLACED', 'restaurant_staff')).toEqual(['CONFIRMED', 'CANCELLED']);
    expect(allowedNextStatuses('CONFIRMED', 'restaurant_staff')).toEqual(['PREPARING', 'CANCELLED']);
    expect(allowedNextStatuses('PREPARING', 'restaurant_staff')).toEqual(['OUT_FOR_DELIVERY']);
    expect(allowedNextStatuses('OUT_FOR_DELIVERY', 'restaurant_staff')).toEqual(['DELIVERED']);
  });

  it('lets customers cancel only from PLACED', () => {
    expect(allowedNextStatuses('PLACED', 'customer')).toEqual(['CANCELLED']);
    expect(allowedNextStatuses('CONFIRMED', 'customer')).toEqual([]);
    expect(allowedNextStatuses('PREPARING', 'customer')).toEqual([]);
  });

  it('lets admin cancel from any non-terminal state', () => {
    expect(allowedNextStatuses('PREPARING', 'admin')).toEqual(['OUT_FOR_DELIVERY', 'CANCELLED']);
    expect(allowedNextStatuses('OUT_FOR_DELIVERY', 'admin')).toEqual(['DELIVERED', 'CANCELLED']);
    expect(allowedNextStatuses('PLACED', 'admin')).toEqual(['CONFIRMED', 'CANCELLED']);
  });

  it('treats DELIVERED and CANCELLED as terminal for every role', () => {
    for (const role of ['customer', 'restaurant_staff', 'admin']) {
      expect(allowedNextStatuses('DELIVERED', role)).toEqual([]);
      expect(allowedNextStatuses('CANCELLED', role)).toEqual([]);
    }
  });
});

describe('canTransition / isGraphTransition', () => {
  it('accepts the full happy path for staff', () => {
    expect(canTransition('PLACED', 'CONFIRMED', 'restaurant_staff')).toBe(true);
    expect(canTransition('CONFIRMED', 'PREPARING', 'restaurant_staff')).toBe(true);
    expect(canTransition('PREPARING', 'OUT_FOR_DELIVERY', 'restaurant_staff')).toBe(true);
    expect(canTransition('OUT_FOR_DELIVERY', 'DELIVERED', 'restaurant_staff')).toBe(true);
  });

  it('rejects skipped and backwards steps in the graph', () => {
    expect(isGraphTransition('PLACED', 'PREPARING')).toBe(false);
    expect(isGraphTransition('PLACED', 'DELIVERED')).toBe(false);
    expect(isGraphTransition('CONFIRMED', 'PLACED')).toBe(false);
    expect(isGraphTransition('DELIVERED', 'CANCELLED')).toBe(false);
    expect(isGraphTransition('PREPARING', 'PREPARING')).toBe(false);
  });

  it('knows admin cancel exists in the graph from PREPARING, staff cancel does not', () => {
    expect(isGraphTransition('PREPARING', 'CANCELLED')).toBe(true);
    expect(canTransition('PREPARING', 'CANCELLED', 'admin')).toBe(true);
    expect(canTransition('PREPARING', 'CANCELLED', 'restaurant_staff')).toBe(false);
  });

  it('rejects customer forward transitions', () => {
    expect(canTransition('PLACED', 'CONFIRMED', 'customer')).toBe(false);
    expect(canTransition('PLACED', 'CANCELLED', 'customer')).toBe(true);
  });
});
