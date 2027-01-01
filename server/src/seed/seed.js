const mongoose = require('mongoose');
const { connectDb, disconnectDb } = require('../config/db');
const Restaurant = require('../models/Restaurant');
const Food = require('../models/Food');
const Order = require('../models/Order');
const Coupon = require('../models/Coupon');
const { restaurants, foods, coupons } = require('./seed-data');

async function seed() {
  await connectDb();

  await Order.deleteMany({});
  await Coupon.deleteMany({});
  await Food.deleteMany({});
  await Restaurant.deleteMany({});

  const displayByName = {
    'Coastal Spice Kitchen': { etaMinutes: 35, opensAt: '07:00', closesAt: '22:30' },
    'Stack & Smoke': { etaMinutes: 25, opensAt: '11:00', closesAt: '23:00' },
    "Nonna's Table": { etaMinutes: 40, opensAt: '12:00', closesAt: '22:00' },
    'Sakura House': { etaMinutes: 45, opensAt: '12:00', closesAt: '22:30' },
    'Tandoor Nights': { etaMinutes: 35, opensAt: '11:00', closesAt: '23:00' },
  };
  const restaurantDocs = restaurants.map((r) => ({ ...r, ...(displayByName[r.name] || {}) }));
  const insertedRestaurants = await Restaurant.insertMany(restaurantDocs);
  const idByName = new Map(insertedRestaurants.map((r) => [r.name, r._id]));

  const foodDocs = foods.map(({ restaurantName, ...food }) => ({
    ...food,
    restaurantId: idByName.get(restaurantName),
  }));
  const unknown = foodDocs.filter((f) => !f.restaurantId);
  if (unknown.length > 0) {
    throw new Error(`Seed foods reference unknown restaurants: ${unknown.map((f) => f.name).join(', ')}`);
  }

  const insertedFoods = await Food.insertMany(foodDocs);
  const insertedCoupons = await Coupon.insertMany(coupons);
  console.log(`Seeded ${insertedRestaurants.length} restaurants, ${insertedFoods.length} foods and ${insertedCoupons.length} coupons.`);
}

if (require.main === module) {
  seed()
    .then(async () => {
      await disconnectDb();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error(err && err.stack ? err.stack : err);
      await disconnectDb().catch(() => {});
      process.exit(1);
    });
}

module.exports = { seed, mongoose };
