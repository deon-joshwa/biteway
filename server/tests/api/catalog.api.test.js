const request = require('supertest');
const mongoose = require('mongoose');
const { connectTestDb, clearDb, disconnectTestDb } = require('../helpers/testDb');
const app = require('../../src/app');
const Restaurant = require('../../src/models/Restaurant');
const Food = require('../../src/models/Food');

let coastal;
let closedCafe;

async function createFixtures() {
  coastal = await Restaurant.create({
    name: 'Coastal Spice Kitchen',
    description: 'Coastal Karnataka home cooking',
    cuisine: ['South Indian', 'Seafood'],
    address: 'Hampankatta, Mangaluru',
    image: 'https://example.com/coastal.jpg',
    rating: 4.4,
    isOpen: true,
    minOrder: 9900,
  });
  await Restaurant.create({
    name: 'SpiceHub',
    description: 'North Indian classics',
    cuisine: ['North Indian'],
    address: 'MG Road, Bengaluru',
    image: 'https://example.com/spice.jpg',
    rating: 4.8,
    isOpen: true,
    minOrder: 9900,
  });
  closedCafe = await Restaurant.create({
    name: 'Closed Cafe',
    description: 'Italian cafe',
    cuisine: ['Italian'],
    address: 'Indiranagar, Bengaluru',
    image: 'https://example.com/closed.jpg',
    rating: 3.9,
    isOpen: false,
    minOrder: 9900,
  });

  await Food.create([
    { restaurantId: coastal._id, name: 'Neer Dosa', description: 'Thin rice crepes', category: 'Breakfast', price: 6000, image: 'https://example.com/dosa.jpg', isVeg: true, isAvailable: true },
    { restaurantId: coastal._id, name: 'Set Dosa', description: 'Spongy dosa set', category: 'Breakfast', price: 5500, image: 'https://example.com/setdosa.jpg', isVeg: true, isAvailable: false },
    { restaurantId: coastal._id, name: 'Kori Rotti', description: 'Chicken curry with wafers', category: 'Main Course', price: 22000, image: 'https://example.com/kori.jpg', isVeg: false, isAvailable: true },
    { restaurantId: coastal._id, name: 'Pomfret Fry', description: 'Masala fried fish', category: 'Seafood', price: 34000, image: 'https://example.com/fish.jpg', isVeg: false, isAvailable: true },
    { restaurantId: closedCafe._id, name: 'Garlic Bread', description: 'Wood-fired garlic bread', category: 'Sides', price: 8900, image: 'https://example.com/bread.jpg', isVeg: true, isAvailable: true },
  ]);
}

beforeAll(async () => {
  await connectTestDb();
});

beforeEach(async () => {
  await clearDb();
  await createFixtures();
});

afterAll(async () => {
  await disconnectTestDb();
});

describe('GET /api/restaurants', () => {
  it('lists all restaurants with the pagination shape and serialized ids', async () => {
    const res = await request(app).get('/api/restaurants');
    expect(res.status).toBe(200);
    expect(res.body.page).toBe(1);
    expect(res.body.limit).toBe(20);
    expect(res.body.total).toBe(3);
    expect(res.body.data).toHaveLength(3);
    expect(res.body.data[0]).not.toHaveProperty('_id');
    expect(res.body.data[0]).not.toHaveProperty('__v');
    expect(typeof res.body.data[0].id).toBe('string');
  });

  it('filters by cuisine (array element, case-insensitive)', async () => {
    const res = await request(app).get('/api/restaurants?cuisine=south%20indian');
    expect(res.status).toBe(200);
    expect(res.body.data.map((r) => r.name)).toEqual(['Coastal Spice Kitchen']);
  });

  it('combines cuisine and minRating filters', async () => {
    const none = await request(app).get('/api/restaurants?cuisine=North%20Indian&minRating=4.9');
    expect(none.body.total).toBe(0);

    const some = await request(app).get('/api/restaurants?minRating=4.5');
    expect(some.body.data.map((r) => r.name)).toEqual(['SpiceHub']);
  });

  it('searches q across name, description and address', async () => {
    const res = await request(app).get('/api/restaurants?q=mangaluru');
    expect(res.body.data.map((r) => r.name)).toEqual(['Coastal Spice Kitchen']);
  });

  it('paginates with page and limit', async () => {
    const res = await request(app).get('/api/restaurants?page=2&limit=2');
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(3);
    expect(res.body.limit).toBe(2);
    expect(res.body.data).toHaveLength(1);
  });

  it('rejects invalid query values with VALIDATION_ERROR', async () => {
    const res = await request(app).get('/api/restaurants?minRating=9');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('GET /api/restaurants/:id', () => {
  it('returns one restaurant', async () => {
    const res = await request(app).get(`/api/restaurants/${coastal._id}`);
    expect(res.status).toBe(200);
    expect(res.body.restaurant.name).toBe('Coastal Spice Kitchen');
    expect(res.body.restaurant.isOpen).toBe(true);
  });

  it('marks closed restaurants with isOpen false', async () => {
    const res = await request(app).get(`/api/restaurants/${closedCafe._id}`);
    expect(res.status).toBe(200);
    expect(res.body.restaurant.isOpen).toBe(false);
  });

  it('returns 404 NOT_FOUND for a missing restaurant', async () => {
    const res = await request(app).get(`/api/restaurants/${new mongoose.Types.ObjectId()}`);
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('returns 400 VALIDATION_ERROR for a malformed id', async () => {
    const res = await request(app).get('/api/restaurants/not-an-id');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('GET /api/restaurants/:id/menu', () => {
  it('returns the menu including unavailable items flagged isAvailable false', async () => {
    const res = await request(app).get(`/api/restaurants/${coastal._id}/menu`);
    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(4);
    const setDosa = res.body.data.find((f) => f.name === 'Set Dosa');
    expect(setDosa.isAvailable).toBe(false);
  });

  it('filters by category, veg and maxPrice combined', async () => {
    const res = await request(app).get(`/api/restaurants/${coastal._id}/menu?category=Breakfast&veg=true&maxPrice=5800`);
    expect(res.status).toBe(200);
    expect(res.body.data.map((f) => f.name)).toEqual(['Set Dosa']);
  });

  it('still returns the menu of a closed restaurant', async () => {
    const res = await request(app).get(`/api/restaurants/${closedCafe._id}/menu`);
    expect(res.status).toBe(200);
    expect(res.body.data.map((f) => f.name)).toEqual(['Garlic Bread']);
  });

  it('returns 404 for a missing restaurant', async () => {
    const res = await request(app).get(`/api/restaurants/${new mongoose.Types.ObjectId()}/menu`);
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});

describe('GET /api/foods', () => {
  it('searches by keyword across restaurants', async () => {
    const dosa = await request(app).get('/api/foods?q=dosa');
    expect(dosa.status).toBe(200);
    expect(dosa.body.data.map((f) => f.name)).toEqual(['Neer Dosa', 'Set Dosa']);

    const garlic = await request(app).get('/api/foods?q=garlic');
    expect(garlic.body.data.map((f) => f.name)).toEqual(['Garlic Bread']);
    expect(garlic.body.data[0].restaurantId).toBe(String(closedCafe._id));
  });

  it('filters by category', async () => {
    const res = await request(app).get('/api/foods?category=Breakfast');
    expect(res.body.total).toBe(2);
  });

  it('combines veg and maxPrice filters', async () => {
    const res = await request(app).get('/api/foods?veg=true&maxPrice=6000');
    expect(res.body.data.map((f) => f.name)).toEqual(['Neer Dosa', 'Set Dosa']);
  });

  it('combines minPrice and maxPrice filters', async () => {
    const res = await request(app).get('/api/foods?minPrice=6000&maxPrice=9000');
    expect(res.body.data.map((f) => f.name)).toEqual(['Garlic Bread', 'Neer Dosa']);
  });

  it('filters non-veg only', async () => {
    const res = await request(app).get('/api/foods?veg=false');
    expect(res.body.data.map((f) => f.name)).toEqual(['Kori Rotti', 'Pomfret Fry']);
  });

  it('paginates results', async () => {
    const res = await request(app).get('/api/foods?page=2&limit=2');
    expect(res.body.total).toBe(5);
    expect(res.body.data.map((f) => f.name)).toEqual(['Neer Dosa', 'Pomfret Fry']);
  });

  it('rejects an invalid veg value', async () => {
    const res = await request(app).get('/api/foods?veg=maybe');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('filters by restaurantId', async () => {
    const res = await request(app).get(`/api/foods?restaurantId=${closedCafe._id}`);
    expect(res.status).toBe(200);
    expect(res.body.data.map((f) => f.name)).toEqual(['Garlic Bread']);
  });
});
