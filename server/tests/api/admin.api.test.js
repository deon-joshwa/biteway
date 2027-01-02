const request = require('supertest');
const mongoose = require('mongoose');
const { connectTestDb, clearDb, disconnectTestDb } = require('../helpers/testDb');
const app = require('../../src/app');
const Restaurant = require('../../src/models/Restaurant');
const Food = require('../../src/models/Food');
const User = require('../../src/models/User');
const Order = require('../../src/models/Order');
const { signToken } = require('../../src/services/authService');

let openRest;
let otherRest;
let openFood;
let otherFood;
let counter = 0;

async function makeUser(role, restaurantId = null) {
  counter += 1;
  return User.create({
    name: `Admin Test ${role}`,
    email: `admintest${counter}@example.com`,
    passwordHash: 'not-used-for-token-tests',
    phone: '9876543210',
    role,
    restaurantId,
  });
}

function cookieFor(user) {
  return `token=${signToken(user)}`;
}

const restaurantPayload = (overrides = {}) => ({
  name: 'New Place',
  description: 'A new restaurant',
  cuisine: ['Indian'],
  address: 'Somewhere, Bengaluru',
  image: 'https://example.com/new.jpg',
  rating: 4.1,
  isOpen: true,
  minOrder: 9900,
  ...overrides,
});

const foodPayload = (restaurantId, overrides = {}) => ({
  restaurantId: String(restaurantId),
  name: 'New Dish',
  description: 'A new dish',
  category: 'Main Course',
  price: 12300,
  image: 'https://example.com/dish.jpg',
  isVeg: true,
  ...overrides,
});

let orderCounter = 0;
async function makeOrder({ user, restaurant, food, status = 'PLACED' }) {
  orderCounter += 1;
  return Order.create({
    orderNumber: `BW-ADM-${String(orderCounter).padStart(4, '0')}`,
    userId: user._id,
    restaurantId: restaurant._id,
    items: [{ foodId: food._id, name: food.name, unitPrice: food.price, quantity: 1, lineTotal: food.price }],
    deliveryAddress: { line: '12 Lalbagh Road', city: 'Mangaluru', pincode: '575003' },
    contactPhone: '9876543210',
    paymentMethod: 'COD',
    subtotal: food.price,
    deliveryFee: 4000,
    tax: Math.round(food.price * 0.05),
    discount: 0,
    total: food.price + 4000 + Math.round(food.price * 0.05),
    status,
    statusHistory: [{ status, at: new Date(), by: user._id }],
  });
}

beforeAll(async () => {
  await connectTestDb();
});

beforeEach(async () => {
  await clearDb();
  openRest = await Restaurant.create({
    name: 'Open Kitchen', description: 'Open', cuisine: ['South Indian'],
    address: 'Mangaluru', image: 'https://example.com/open.jpg', rating: 4.4, isOpen: true, minOrder: 9900,
  });
  otherRest = await Restaurant.create({
    name: 'Other Kitchen', description: 'Other', cuisine: ['Japanese'],
    address: 'Bengaluru', image: 'https://example.com/other.jpg', rating: 4.5, isOpen: true, minOrder: 9900,
  });
  openFood = await Food.create({
    restaurantId: openRest._id, name: 'Neer Dosa', description: 'Crepes', category: 'Breakfast', price: 6000,
    image: 'https://example.com/dosa.jpg', isVeg: true, isAvailable: true,
  });
  otherFood = await Food.create({
    restaurantId: otherRest._id, name: 'Sushi Set', description: 'Sushi', category: 'Sushi', price: 30000,
    image: 'https://example.com/sushi.jpg', isVeg: false, isAvailable: true,
  });
});

afterAll(async () => {
  await disconnectTestDb();
});

describe('restaurant admin endpoints', () => {
  it('lets admin create a restaurant; staff/customer/anon cannot', async () => {
    const admin = await makeUser('admin');
    const staff = await makeUser('restaurant_staff', openRest._id);
    const customer = await makeUser('customer');

    const created = await request(app)
      .post('/api/restaurants')
      .set('Cookie', cookieFor(admin))
      .send(restaurantPayload());
    expect(created.status).toBe(201);
    expect(created.body.restaurant.name).toBe('New Place');

    const staffRes = await request(app)
      .post('/api/restaurants')
      .set('Cookie', cookieFor(staff))
      .send(restaurantPayload());
    expect(staffRes.status).toBe(403);

    const customerRes = await request(app)
      .post('/api/restaurants')
      .set('Cookie', cookieFor(customer))
      .send(restaurantPayload());
    expect(customerRes.status).toBe(403);

    const anon = await request(app).post('/api/restaurants').send(restaurantPayload());
    expect(anon.status).toBe(401);
  });

  it('validates restaurant payloads', async () => {
    const admin = await makeUser('admin');
    const res = await request(app)
      .post('/api/restaurants')
      .set('Cookie', cookieFor(admin))
      .send(restaurantPayload({ rating: 9, cuisine: [] }));
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects non-https image URLs for restaurants and foods', async () => {
    const admin = await makeUser('admin');

    const badRestaurant = await request(app)
      .post('/api/restaurants')
      .set('Cookie', cookieFor(admin))
      .send(restaurantPayload({ image: 'http://example.com/unsafe.jpg' }));
    expect(badRestaurant.status).toBe(400);
    expect(badRestaurant.body.error.code).toBe('VALIDATION_ERROR');
    expect(badRestaurant.body.error.details.join(' ')).toContain('https');

    const badFood = await request(app)
      .post('/api/foods')
      .set('Cookie', cookieFor(admin))
      .send(foodPayload(openRest._id, { image: 'http://example.com/unsafe.jpg' }));
    expect(badFood.status).toBe(400);
    expect(badFood.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('lets admin edit any restaurant and staff only their own', async () => {
    const admin = await makeUser('admin');
    const ownStaff = await makeUser('restaurant_staff', openRest._id);
    const otherStaff = await makeUser('restaurant_staff', otherRest._id);

    const byAdmin = await request(app)
      .patch(`/api/restaurants/${otherRest._id}`)
      .set('Cookie', cookieFor(admin))
      .send({ isOpen: false });
    expect(byAdmin.status).toBe(200);
    expect(byAdmin.body.restaurant.isOpen).toBe(false);

    const byOwn = await request(app)
      .patch(`/api/restaurants/${openRest._id}`)
      .set('Cookie', cookieFor(ownStaff))
      .send({ name: 'Renamed Kitchen' });
    expect(byOwn.status).toBe(200);
    expect(byOwn.body.restaurant.name).toBe('Renamed Kitchen');

    const byOther = await request(app)
      .patch(`/api/restaurants/${openRest._id}`)
      .set('Cookie', cookieFor(otherStaff))
      .send({ name: 'Nope' });
    expect(byOther.status).toBe(403);
    expect(byOther.body.error.code).toBe('FORBIDDEN');

    const missing = await request(app)
      .patch(`/api/restaurants/${new mongoose.Types.ObjectId()}`)
      .set('Cookie', cookieFor(admin))
      .send({ name: 'Ghost' });
    expect(missing.status).toBe(404);
  });
});

describe('food admin endpoints', () => {
  it('lets admin create any food and staff only for their own restaurant', async () => {
    const admin = await makeUser('admin');
    const ownStaff = await makeUser('restaurant_staff', openRest._id);
    const otherStaff = await makeUser('restaurant_staff', otherRest._id);

    const byAdmin = await request(app)
      .post('/api/foods')
      .set('Cookie', cookieFor(admin))
      .send(foodPayload(otherRest._id));
    expect(byAdmin.status).toBe(201);
    expect(byAdmin.body.food.restaurantId).toBe(String(otherRest._id));

    const byOwn = await request(app)
      .post('/api/foods')
      .set('Cookie', cookieFor(ownStaff))
      .send(foodPayload(openRest._id, { name: 'Staff Dish' }));
    expect(byOwn.status).toBe(201);

    const byOther = await request(app)
      .post('/api/foods')
      .set('Cookie', cookieFor(otherStaff))
      .send(foodPayload(openRest._id, { name: 'Forbidden Dish' }));
    expect(byOther.status).toBe(403);
    expect(byOther.body.error.code).toBe('FORBIDDEN');
  });

  it('returns NOT_FOUND when creating food for a missing restaurant (admin)', async () => {
    const admin = await makeUser('admin');
    const res = await request(app)
      .post('/api/foods')
      .set('Cookie', cookieFor(admin))
      .send(foodPayload(new mongoose.Types.ObjectId()));
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('edits food price/availability with staff scoping', async () => {
    const admin = await makeUser('admin');
    const ownStaff = await makeUser('restaurant_staff', openRest._id);
    const otherStaff = await makeUser('restaurant_staff', otherRest._id);

    const byAdmin = await request(app)
      .patch(`/api/foods/${otherFood._id}`)
      .set('Cookie', cookieFor(admin))
      .send({ price: 31000 });
    expect(byAdmin.status).toBe(200);
    expect(byAdmin.body.food.price).toBe(31000);

    const byOwn = await request(app)
      .patch(`/api/foods/${openFood._id}`)
      .set('Cookie', cookieFor(ownStaff))
      .send({ isAvailable: false });
    expect(byOwn.body.food.isAvailable).toBe(false);

    const byOther = await request(app)
      .patch(`/api/foods/${openFood._id}`)
      .set('Cookie', cookieFor(otherStaff))
      .send({ price: 1 });
    expect(byOther.status).toBe(403);

    const missing = await request(app)
      .patch(`/api/foods/${new mongoose.Types.ObjectId()}`)
      .set('Cookie', cookieFor(admin))
      .send({ price: 1 });
    expect(missing.status).toBe(404);
    expect(missing.body.error.code).toBe('FOOD_NOT_FOUND');
  });

  it('soft-deletes food: returns isAvailable false and keeps the document', async () => {
    const admin = await makeUser('admin');
    const otherStaff = await makeUser('restaurant_staff', otherRest._id);

    const forbidden = await request(app)
      .delete(`/api/foods/${openFood._id}`)
      .set('Cookie', cookieFor(otherStaff));
    expect(forbidden.status).toBe(403);

    const res = await request(app).delete(`/api/foods/${openFood._id}`).set('Cookie', cookieFor(admin));
    expect(res.status).toBe(200);
    expect(res.body.food.isAvailable).toBe(false);

    const stored = await Food.findById(openFood._id);
    expect(stored).toBeTruthy();
    expect(stored.isAvailable).toBe(false);

    const menu = await request(app).get(`/api/restaurants/${openRest._id}/menu`);
    expect(menu.body.data.find((f) => f.id === String(openFood._id)).isAvailable).toBe(false);
  });
});

describe('GET /api/admin/orders', () => {
  it('lets admin list all orders with status and date filters', async () => {
    const customer = await makeUser('customer');
    const admin = await makeUser('admin');
    const older = await makeOrder({ user: customer, restaurant: openRest, food: openFood, status: 'PLACED' });
    await makeOrder({ user: customer, restaurant: otherRest, food: otherFood, status: 'DELIVERED' });
    await Order.collection.updateOne(
      { _id: older._id },
      { $set: { createdAt: new Date('2026-01-01T10:00:00Z') } }
    );

    const all = await request(app).get('/api/admin/orders').set('Cookie', cookieFor(admin));
    expect(all.status).toBe(200);
    expect(all.body.total).toBe(2);

    const byStatus = await request(app)
      .get('/api/admin/orders?status=DELIVERED')
      .set('Cookie', cookieFor(admin));
    expect(byStatus.body.total).toBe(1);
    expect(byStatus.body.data[0].status).toBe('DELIVERED');

    const byDate = await request(app)
      .get('/api/admin/orders?from=2026-01-01T00:00:00Z&to=2026-01-02T00:00:00Z')
      .set('Cookie', cookieFor(admin));
    expect(byDate.body.data.map((o) => o.id)).toEqual([String(older._id)]);

    const byRestaurant = await request(app)
      .get(`/api/admin/orders?restaurantId=${otherRest._id}`)
      .set('Cookie', cookieFor(admin));
    expect(byRestaurant.body.total).toBe(1);
    expect(byRestaurant.body.data[0].restaurantId).toBe(String(otherRest._id));

    const byQuery = await request(app)
      .get(`/api/admin/orders?q=${encodeURIComponent(older.orderNumber.slice(0, 4))}`)
      .set('Cookie', cookieFor(admin));
    expect(byQuery.body.data.map((o) => o.id)).toContain(String(older._id));

    const noMatch = await request(app)
      .get('/api/admin/orders?q=ZZZZ-NONE')
      .set('Cookie', cookieFor(admin));
    expect(noMatch.body.total).toBe(0);
  });

  it('forbids staff and customers', async () => {
    const staff = await makeUser('restaurant_staff', openRest._id);
    const customer = await makeUser('customer');

    const staffRes = await request(app).get('/api/admin/orders').set('Cookie', cookieFor(staff));
    expect(staffRes.status).toBe(403);

    const customerRes = await request(app).get('/api/admin/orders').set('Cookie', cookieFor(customer));
    expect(customerRes.status).toBe(403);

    const anon = await request(app).get('/api/admin/orders');
    expect(anon.status).toBe(401);
  });
});
