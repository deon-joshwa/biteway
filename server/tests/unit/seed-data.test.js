const { restaurants, foods } = require('../../src/seed/seed-data');

describe('seed data', () => {
  it('has 5 restaurants with unique names', () => {
    expect(restaurants).toHaveLength(5);
    expect(new Set(restaurants.map((r) => r.name)).size).toBe(5);
    expect(restaurants.some((r) => !r.isOpen)).toBe(true);
  });

  it('has at least 40 foods, every one belonging to a seeded restaurant', () => {
    expect(foods.length).toBeGreaterThanOrEqual(40);
    const names = new Set(restaurants.map((r) => r.name));
    for (const food of foods) {
      expect(names.has(food.restaurantName)).toBe(true);
    }
  });

  it('gives every restaurant several foods', () => {
    for (const restaurant of restaurants) {
      const count = foods.filter((f) => f.restaurantName === restaurant.name).length;
      expect(count).toBeGreaterThanOrEqual(6);
    }
  });

  it('uses integer paise prices and boolean veg flags', () => {
    for (const food of foods) {
      expect(Number.isInteger(food.price)).toBe(true);
      expect(food.price).toBeGreaterThan(0);
      expect(typeof food.isVeg).toBe('boolean');
      expect(typeof food.isAvailable).toBe('boolean');
    }
  });
});
