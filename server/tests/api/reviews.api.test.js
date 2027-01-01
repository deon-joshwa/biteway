const request = require('supertest');
const mongoose = require('mongoose');
const { connectTestDb, clearDb, disconnectTestDb } = require('../helpers/testDb');
const app = require('../../src/app');
const Restaurant = require('../../src/models/Restaurant');
const Food = require('../../src/models/Food');
const User = require('../../src/models/User');
const Order = require('../../src/models/Order');
const { signToken } = require('../../src/services/authService');

let restaurant;
let otherRestaurant;
let food;
let customer;
let counter = 0;

function cookieFor(user) {
  return `token=${signToken(user)}`;
}

const customerCookie = () => cookieFor(customer);

async function makeOrder({ user = customer, rest = restaurant, status = 'DELIVERED' }) {
  counter += 1;
  return Order.create({
    orderNumber: `BW-REV-${String(counter).padStart(4, '0')}`,
    userId: user._id,
    restaurantId: rest._id,
    items: [{ foodId: food._id, name: food.name, unitPrice: food.price, quantity: 1, lineTotal: food.price }],
    deliveryAddress: { line: '12 Lalbagh Road', city: 'Mangaluru', pincode: '575003' },
    contactPhone: '9876543210',
    paymentMethod: 'COD',
    subtotal: food.price,
    deliveryFee: 4000,
    tax: 300,
    discount: 0,
    total: food.price + 4300,
    status,
    statusHistory: [{ status, at: new Date(), by: user._id }],
  });
}

const reviewPayload = (order, overrides = {}) => ({
  restaurantId: String(restaurant._id),
  orderId: String(order._id),
  rating: 5,
  comment: 'Loved it',
  ...overrides,
});

beforeAll(async () => {
  await connectTestDb();
});

beforeEach(async () => {
  await clearDb();
  restaurant = await Restaurant.create({
    name: 'Review Kitchen', description: 'Rated kitchen', cuisine: ['Indian'],
    address: 'Mangaluru', image: 'https://example.com/r.jpg', rating: 0, reviewCount: 0, isOpen: true, minOrder: 9900,
  });
  otherRestaurant = await Restaurant.create({
    name: 'Other Kitchen', description: 'Other', cuisine: ['Italian'],
    address: 'Bengaluru', image: 'https://example.com/o.jpg', rating: 0, reviewCount: 0, isOpen: true, minOrder: 9900,
  });
  food = await Food.create({
    restaurantId: restaurant._id, name: 'Neer Dosa', description: 'Crepes', category: 'Breakfast',
    price: 6000, image: 'https://example.com/dosa.jpg', isVeg: true, isAvailable: true,
  });
  counter += 1;
  customer = await User.create({
    name: 'Reviewer',
    email: `reviewer${counter}@example.com`,
    passwordHash: 'not-used-for-token-tests',
    phone: '9876543210',
    role: 'customer',
  });
});

afterAll(async () => {
  await disconnectTestDb();
});

describe('POST /api/reviews', () => {
  it('creates a review for a delivered own order and aggregates the restaurant rating', async () => {
    const order = await makeOrder({});
    const res = await request(app).post('/api/reviews').set('Cookie', customerCookie()).send(reviewPayload(order));

    expect(res.status).toBe(201);
    expect(res.body.review).toMatchObject({ rating: 5, comment: 'Loved it', restaurantId: String(restaurant._id) });
    expect(res.body.review.user.name).toBe('Reviewer');

    const stored = await Restaurant.findById(restaurant._id);
    expect(stored.rating).toBe(5);
    expect(stored.reviewCount).toBe(1);

    const second = await makeOrder({});
    await request(app)
      .post('/api/reviews')
      .set('Cookie', customerCookie())
      .send(reviewPayload(second, { rating: 3, comment: 'Okay' }));
    const afterSecond = await Restaurant.findById(restaurant._id);
    expect(afterSecond.rating).toBe(4);
    expect(afterSecond.reviewCount).toBe(2);
  });

  it('rejects reviews for non-delivered orders with ORDER_NOT_DELIVERED', async () => {
    const order = await makeOrder({ status: 'CONFIRMED' });
    const res = await request(app).post('/api/reviews').set('Cookie', customerCookie()).send(reviewPayload(order));
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('ORDER_NOT_DELIVERED');
  });

  it('rejects a second review for the same order', async () => {
    const order = await makeOrder({});
    await request(app).post('/api/reviews').set('Cookie', customerCookie()).send(reviewPayload(order));
    const again = await request(app).post('/api/reviews').set('Cookie', customerCookie()).send(reviewPayload(order));
    expect(again.status).toBe(409);
    expect(again.body.error.code).toBe('REVIEW_ALREADY_EXISTS');
  });

  it('forbids reviewing another customer order and mismatched restaurants', async () => {
    counter += 1;
    const stranger = await User.create({
      name: 'Stranger', email: `stranger${counter}@example.com`, passwordHash: 'x',
      phone: '9876543210', role: 'customer',
    });
    const order = await makeOrder({});

    const byStranger = await request(app)
      .post('/api/reviews')
      .set('Cookie', cookieFor(stranger))
      .send(reviewPayload(order));
    expect(byStranger.status).toBe(403);

    const mismatched = await request(app)
      .post('/api/reviews')
      .set('Cookie', customerCookie())
      .send(reviewPayload(order, { restaurantId: String(otherRestaurant._id) }));
    expect(mismatched.status).toBe(400);
    expect(mismatched.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('validates rating bounds and requires a customer', async () => {
    const order = await makeOrder({});
    const badRating = await request(app)
      .post('/api/reviews')
      .set('Cookie', customerCookie())
      .send(reviewPayload(order, { rating: 6 }));
    expect(badRating.status).toBe(400);
    expect(badRating.body.error.code).toBe('VALIDATION_ERROR');

    const anon = await request(app).post('/api/reviews').send(reviewPayload(order));
    expect(anon.status).toBe(401);

    const missing = await request(app)
      .post('/api/reviews')
      .set('Cookie', customerCookie())
      .send(reviewPayload(order, { orderId: String(new mongoose.Types.ObjectId()) }));
    expect(missing.status).toBe(404);
    expect(missing.body.error.code).toBe('NOT_FOUND');
  });
});

describe('GET /api/restaurants/:id/reviews', () => {
  it('lists reviews newest first with reviewer names and pagination shape', async () => {
    const first = await makeOrder({});
    const second = await makeOrder({});
    await request(app).post('/api/reviews').set('Cookie', customerCookie()).send(reviewPayload(first, { rating: 4 }));
    await request(app)
      .post('/api/reviews')
      .set('Cookie', customerCookie())
      .send(reviewPayload(second, { rating: 5, comment: 'Second' }));

    const res = await request(app).get(`/api/restaurants/${restaurant._id}/reviews`);
    expect(res.status).toBe(200);
    expect(res.body.total).toBe(2);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.data[0].comment).toBe('Second');
    expect(res.body.data[0].user.name).toBe('Reviewer');
  });

  it('returns 404 for a missing restaurant', async () => {
    const res = await request(app).get(`/api/restaurants/${new mongoose.Types.ObjectId()}/reviews`);
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});
