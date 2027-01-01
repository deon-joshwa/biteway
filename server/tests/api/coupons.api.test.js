const request = require('supertest');
const { connectTestDb, clearDb, disconnectTestDb } = require('../helpers/testDb');
const app = require('../../src/app');
const Restaurant = require('../../src/models/Restaurant');
const Food = require('../../src/models/Food');
const User = require('../../src/models/User');
const Coupon = require('../../src/models/Coupon');
const Order = require('../../src/models/Order');
const { signToken } = require('../../src/services/authService');

let openRest;
let otherRest;
let dosa;
let kori;
let counter = 0;

async function makeUser(role, restaurantId = null) {
  counter += 1;
  return User.create({
    name: `Coupon ${role}`,
    email: `coupon${counter}@example.com`,
    passwordHash: 'not-used-for-token-tests',
    phone: '9876543210',
    role,
    restaurantId,
  });
}

function cookieFor(user) {
  return `token=${signToken(user)}`;
}

async function customerAgent() {
  counter += 1;
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/register').send({
    name: 'Coupon Customer',
    email: `coupon-customer${counter}@example.com`,
    password: 'password123',
    phone: '9876543210',
  });
  expect(res.status).toBe(201);
  return agent;
}

const quoteBody = (overrides = {}) => ({
  restaurantId: String(openRest._id),
  items: [{ foodId: String(dosa._id), quantity: 2 }],
  ...overrides,
});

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
  dosa = await Food.create({
    restaurantId: openRest._id, name: 'Neer Dosa', description: 'Crepes', category: 'Breakfast', price: 6000,
    image: 'https://example.com/dosa.jpg', isVeg: true, isAvailable: true,
  });
  kori = await Food.create({
    restaurantId: openRest._id, name: 'Kori Rotti', description: 'Chicken curry', category: 'Main Course', price: 22000,
    image: 'https://example.com/kori.jpg', isVeg: false, isAvailable: true,
  });
  await Coupon.create([
    { code: 'WELCOME10', discountType: 'percent', discountValue: 10, maxDiscountPaise: 50000, minimumOrderPaise: 9900, isActive: true },
    { code: 'FLAT50', discountType: 'flat', discountValue: 5000, minimumOrderPaise: 19900, isActive: true },
    { code: 'OLD10', discountType: 'percent', discountValue: 10, expiresAt: new Date('2020-01-01T00:00:00Z'), isActive: true },
    { code: 'OFF10', discountType: 'percent', discountValue: 10, isActive: false },
    { code: 'SCOPED20', discountType: 'percent', discountValue: 20, restaurantId: otherRest._id, isActive: true },
  ]);
});

afterAll(async () => {
  await disconnectTestDb();
});

describe('coupons on quote and order placement', () => {
  it('quotes with a percent coupon: discount before tax, couponCode echoed', async () => {
    const agent = await customerAgent();
    const res = await agent.post('/api/orders/quote').send(quoteBody({ couponCode: 'welcome10' }));
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      subtotal: 12000, discount: 1200, deliveryFee: 4000, tax: 540, total: 15340, couponCode: 'WELCOME10',
    });
  });

  it('validates a coupon via POST /api/coupons/validate', async () => {
    const agent = await customerAgent();
    const res = await agent.post('/api/coupons/validate').send(quoteBody({ code: 'WELCOME10' }));
    expect(res.status).toBe(200);
    expect(res.body.coupon).toMatchObject({ code: 'WELCOME10', discountType: 'percent', discountValue: 10 });
    expect(res.body.discount).toBe(1200);
    expect(res.body.total).toBe(15340);
  });

  it('places an order with the coupon discount and stores couponCode', async () => {
    const agent = await customerAgent();
    const res = await agent.post('/api/orders').send({
      restaurantId: String(openRest._id),
      items: [{ foodId: String(dosa._id), quantity: 2 }],
      deliveryAddress: { line: '12 Lalbagh Road', city: 'Mangaluru', pincode: '575003' },
      contactPhone: '9876543210',
      expectedTotal: 15340,
      couponCode: 'WELCOME10',
    });
    expect(res.status).toBe(201);
    expect(res.body.order.discount).toBe(1200);
    expect(res.body.order.couponCode).toBe('WELCOME10');
    expect(res.body.order.total).toBe(15340);

    const stored = await Order.findById(res.body.order.id);
    expect(stored.couponCode).toBe('WELCOME10');
    expect(stored.discount).toBe(1200);
  });

  it('rejects unknown, inactive, expired, below-minimum and wrong-restaurant coupons', async () => {
    const agent = await customerAgent();
    const quote = (couponCode) => agent.post('/api/orders/quote').send(quoteBody({ couponCode }));

    const notFound = await quote('NOPE');
    expect(notFound.status).toBe(404);
    expect(notFound.body.error.code).toBe('COUPON_NOT_FOUND');

    const inactive = await quote('OFF10');
    expect(inactive.status).toBe(409);
    expect(inactive.body.error.code).toBe('COUPON_INACTIVE');

    const expired = await quote('OLD10');
    expect(expired.status).toBe(409);
    expect(expired.body.error.code).toBe('COUPON_EXPIRED');

    const belowCouponMin = await quote('FLAT50'); // subtotal 12000 < 19900 coupon minimum
    expect(belowCouponMin.status).toBe(409);
    expect(belowCouponMin.body.error.code).toBe('COUPON_MIN_NOT_MET');

    const scoped = await quote('SCOPED20');
    expect(scoped.status).toBe(409);
    expect(scoped.body.error.code).toBe('COUPON_NOT_APPLICABLE');

    // FLAT50 does apply once the subtotal reaches its minimum (kori 22000).
    const flatOk = await agent.post('/api/orders/quote').send({
      restaurantId: String(openRest._id),
      items: [{ foodId: String(kori._id), quantity: 1 }],
      couponCode: 'FLAT50',
    });
    expect(flatOk.status).toBe(200);
    expect(flatOk.body.discount).toBe(5000);
  });
});

describe('admin coupon CRUD', () => {
  it('lets admin create, list, deactivate and delete coupons; customers cannot', async () => {
    const admin = await makeUser('admin');
    const customer = await makeUser('customer');

    const created = await request(app)
      .post('/api/admin/coupons')
      .set('Cookie', cookieFor(admin))
      .send({ code: 'new20', discountType: 'percent', discountValue: 20, minimumOrderPaise: 5000 });
    expect(created.status).to201;
    expect(created.body.coupon.code).toBe('NEW20');

    const duplicate = await request(app)
      .post('/api/admin/coupons')
      .set('Cookie', cookieFor(admin))
      .send({ code: 'NEW20', discountType: 'flat', discountValue: 1000 });
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error.code).toBe('COUPON_CODE_TAKEN');

    const byCustomer = await request(app)
      .post('/api/admin/coupons')
      .set('Cookie', cookieFor(customer))
      .send({ code: 'HACK10', discountType: 'percent', discountValue: 10 });
    expect(byCustomer.status).toBe(403);

    const list = await request(app).get('/api/admin/coupons').set('Cookie', cookieFor(admin));
    expect(list.status).toBe(200);
    expect(list.body.total).toBeGreaterThanOrEqual(6);

    const patched = await request(app)
      .patch(`/api/admin/coupons/${created.body.coupon.id}`)
      .set('Cookie', cookieFor(admin))
      .send({ isActive: false });
    expect(patched.status).toBe(200);
    expect(patched.body.coupon.isActive).toBe(false);

    const removed = await request(app)
      .delete(`/api/admin/coupons/${created.body.coupon.id}`)
      .set('Cookie', cookieFor(admin));
    expect(removed.status).toBe(200);
    expect(await Coupon.findById(created.body.coupon.id)).toBeNull();
  });

  it('rejects percent values over 100', async () => {
    const admin = await makeUser('admin');
    const res = await request(app)
      .post('/api/admin/coupons')
      .set('Cookie', cookieFor(admin))
      .send({ code: 'TOOMUCH', discountType: 'percent', discountValue: 150 });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});
