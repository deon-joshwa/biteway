const mongoose = require('mongoose');
const { connectDb, disconnectDb } = require('../config/db');
const Restaurant = require('../models/Restaurant');
const Food = require('../models/Food');
const Order = require('../models/Order');
const { restaurants, foods } = require('./seed-data');

async function seed() {
  await connectDb();

  await Order.deleteMany({});
  await Food.deleteMany({});
  await Restaurant.deleteMany({});

  const insertedRestaurants = await Restaurant.insertMany(restaurants);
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
  console.log(`Seeded ${insertedRestaurants.length} restaurants and ${insertedFoods.length} foods.`);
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
