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
let closedRest;
let otherRest;
let dosa;
let prawn;
let bigPlate;
let cheapBite;
let otherFood;
let counter = 0;

async function createFixtures() {
  openRest = await Restaurant.create({
    name: 'Open Kitchen', description: 'Open restaurant', cuisine: ['South Indian'],
    address: 'Mangaluru', image: 'https://example.com/open.jpg', rating: 4.4, isOpen: true, minOrder: 9900,
  });
  closedRest = await Restaurant.create({
    name: 'Closed Kitchen', description: 'Closed restaurant', cuisine: ['Italian'],
    address: 'Bengaluru', image: 'https://example.com/closed.jpg', rating: 4.0, isOpen: false, minOrder: 9900,
  });
  otherRest = await Restaurant.create({
    name: 'Other Kitchen', description: 'Other restaurant', cuisine: ['Japanese'],
    address: 'Bengaluru', image: 'https://example.com/other.jpg', rating: 4.5, isOpen: true, minOrder: 9900,
  });

  [dosa, , prawn, bigPlate, cheapBite] = await Food.create([
    { restaurantId: openRest._id, name: 'Neer Dosa', description: 'Crepes', category: 'Breakfast', price: 6000, image: 'https://example.com/dosa.jpg', isVeg: true, isAvailable: true },
    { restaurantId: openRest._id, name: 'Kori Rotti', description: 'Chicken curry', category: 'Main Course', price: 22000, image: 'https://example.com/kori.jpg', isVeg: false, isAvailable: true },
    { restaurantId: openRest._id, name: 'Prawn Fry', description: 'Fried prawns', category: 'Seafood', price: 34000, image: 'https://example.com/prawn.jpg', isVeg: false, isAvailable: false },
    { restaurantId: openRest._id, name: 'Grand Thali', description: 'Big thali', category: 'Thali', price: 50000, image: 'https://example.com/thali.jpg', isVeg: true, isAvailable: true },
    { restaurantId: openRest._id, name: 'Cheap Bite', description: 'Small snack', category: 'Snacks', price: 3000, image: 'https://example.com/cheap.jpg', isVeg: true, isAvailable: true },
  ]);
  [otherFood] = await Food.create([
    { restaurantId: otherRest._id, name: 'Sushi Set', description: 'Sushi', category: 'Sushi', price: 30000, image: 'https://example.com/sushi.jpg', isVeg: false, isAvailable: true },
  ]);
  await Food.create({
    restaurantId: closedRest._id, name: 'Closed Pasta', description: 'Pasta', category: 'Pasta', price: 15000, image: 'https://example.com/pasta.jpg', isVeg: true, isAvailable: true,
  });
}

async function customerAgent() {
  counter += 1;
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/register').send({
    name: 'Order Customer',
    email: `order${counter}@example.com`,
    password: 'password123',
    phone: '9876543210',
  });
  expect(res.status).toBe(201);
  return agent;
}

async function roleCookie(role, restaurantId = null) {
  const user = await User.create({
    name: `Role ${role}`,
    email: `role-${role}-${Date.now()}-${Math.random()}@example.com`,
    passwordHash: 'not-used-for-token-tests',
    phone: '9876543210',
    role,
    restaurantId,
  });
  return `token=${signToken(user)}`;
}

async function makeDirectUser(role = 'customer', restaurantId = null) {
  counter += 1;
  return User.create({
    name: `Direct ${role}`,
    email: `direct-${role}-${counter}@example.com`,
    passwordHash: 'not-used-for-token-tests',
    phone: '9876543210',
    role,
    restaurantId,
  });
}

function cookieFor(user) {
  return `token=${signToken(user)}`;
}

let orderCounter = 0;
async function makeOrder({ user, restaurant, status = 'PLACED', food = null }) {
  orderCounter += 1;
  const itemFood = food || dosa;
  return Order.create({
    orderNumber: `BW-TEST-${String(orderCounter).padStart(4, '0')}`,
    userId: user._id,
    restaurantId: restaurant._id,
    items: [{
      foodId: itemFood._id,
      name: itemFood.name,
      unitPrice: itemFood.price,
      quantity: 1,
      lineTotal: itemFood.price,
    }],
    deliveryAddress: { line: '12 Lalbagh Road', city: 'Mangaluru', pincode: '575003' },
    contactPhone: '9876543210',
    instructions: '',
    paymentMethod: 'COD',
    subtotal: itemFood.price,
    deliveryFee: 4000,
    tax: Math.round(itemFood.price * 0.05),
    discount: 0,
    total: itemFood.price + 4000 + Math.round(itemFood.price * 0.05),
    status,
    statusHistory: [{ status, at: new Date(), by: user._id }],
  });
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

describe('POST /api/orders/quote', () => {
  it('returns server-priced totals and snapshot lines without saving', async () => {
    const agent = await customerAgent();
    const res = await agent.post('/api/orders/quote').send({
      restaurantId: String(openRest._id),
      items: [{ foodId: String(dosa._id), quantity: 2 }],
    });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ subtotal: 12000, deliveryFee: 4000, tax: 600, discount: 0, total: 16600 });
    expect(res.body.lines).toEqual([
      { foodId: String(dosa._id), name: 'Neer Dosa', unitPrice: 6000, quantity: 2, lineTotal: 12000 },
    ]);
  });

  it('applies free delivery at or above the threshold', async () => {
    const agent = await customerAgent();
    const res = await agent.post('/api/orders/quote').send({
      restaurantId: String(openRest._id),
      items: [{ foodId: String(bigPlate._id), quantity: 1 }],
    });
    expect(res.status).toBe(200);
    expect(res.body.deliveryFee).toBe(0);
    expect(res.body.total).toBe(52500);
  });

  it('requires a logged-in customer', async () => {
    const anon = await request(app).post('/api/orders/quote').send({
      restaurantId: String(openRest._id),
      items: [{ foodId: String(dosa._id), quantity: 1 }],
    });
    expect(anon.status).toBe(401);
    expect(anon.body.error.code).toBe('UNAUTHENTICATED');

    const staffRes = await request(app)
      .post('/api/orders/quote')
      .set('Cookie', await roleCookie('restaurant_staff', openRest._id))
      .send({ restaurantId: String(openRest._id), items: [{ foodId: String(dosa._id), quantity: 1 }] });
    expect(staffRes.status).toBe(403);
    expect(staffRes.body.error.code).toBe('FORBIDDEN');
  });

  it('rejects each cart failure with its documented code, in order', async () => {
    const agent = await customerAgent();
    const quote = (body) => agent.post('/api/orders/quote').send(body);

    const empty = await quote({ restaurantId: String(openRest._id), items: [] });
    expect(empty.status).toBe(400);
    expect(empty.body.error.code).toBe('CART_EMPTY');

    const tooLarge = await quote({
      restaurantId: String(openRest._id),
      items: Array.from({ length: 31 }, () => ({ foodId: String(dosa._id), quantity: 1 })),
    });
    expect(tooLarge.status).toBe(400);
    expect(tooLarge.body.error.code).toBe('CART_TOO_LARGE');

    const missing = await quote({
      restaurantId: String(openRest._id),
      items: [{ foodId: String(new mongoose.Types.ObjectId()), quantity: 1 }],
    });
    expect(missing.status).toBe(404);
    expect(missing.body.error.code).toBe('FOOD_NOT_FOUND');

    const mixed = await quote({
      restaurantId: String(openRest._id),
      items: [
        { foodId: String(dosa._id), quantity: 1 },
        { foodId: String(otherFood._id), quantity: 1 },
      ],
    });
    expect(mixed.status).toBe(409);
    expect(mixed.body.error.code).toBe('MIXED_RESTAURANTS');

    const closedFood = await Food.findOne({ name: 'Closed Pasta' });
    const closed = await quote({
      restaurantId: String(closedRest._id),
      items: [{ foodId: String(closedFood._id), quantity: 1 }],
    });
    expect(closed.status).toBe(409);
    expect(closed.body.error.code).toBe('RESTAURANT_CLOSED');

    const unavailable = await quote({
      restaurantId: String(openRest._id),
      items: [{ foodId: String(prawn._id), quantity: 1 }],
    });
    expect(unavailable.status).toBe(409);
    expect(unavailable.body.error.code).toBe('ITEM_UNAVAILABLE');
    expect(unavailable.body.error.details).toContain('Prawn Fry');

    for (const quantity of [0, 11, 1.5]) {
      const badQty = await quote({
        restaurantId: String(openRest._id),
        items: [{ foodId: String(dosa._id), quantity }],
      });
      expect(badQty.status).toBe(400);
      expect(badQty.body.error.code).toBe('INVALID_QUANTITY');
    }

    const belowMin = await quote({
      restaurantId: String(openRest._id),
      items: [{ foodId: String(cheapBite._id), quantity: 1 }],
    });
    expect(belowMin.status).toBe(409);
    expect(belowMin.body.error.code).toBe('BELOW_MINIMUM_ORDER');
  });
});

describe('POST /api/orders', () => {
  const address = { label: 'Home', line: '12 Lalbagh Road', city: 'Mangaluru', pincode: '575003' };

  function validPayload(overrides = {}) {
    return {
      restaurantId: String(openRest._id),
      items: [{ foodId: String(dosa._id), quantity: 2 }],
      deliveryAddress: address,
      contactPhone: '9876543210',
      instructions: 'Ring twice',
      expectedTotal: 16600,
      ...overrides,
    };
  }

  it('places an order with snapshot prices and PLACED status', async () => {
    const agent = await customerAgent();
    const res = await agent.post('/api/orders').send(validPayload());

    expect(res.status).toBe(201);
    expect(res.body.order.status).toBe('PLACED');
    expect(res.body.order.orderNumber).toMatch(/^BW-\d{6}-\d{4}$/);
    expect(res.body.order.paymentMethod).toBe('COD');
    expect(res.body.order.total).toBe(16600);
    expect(res.body.order.items[0]).toMatchObject({ name: 'Neer Dosa', unitPrice: 6000, quantity: 2, lineTotal: 12000 });
    expect(res.body.order.statusHistory).toHaveLength(1);
    expect(res.body.order.statusHistory[0].status).toBe('PLACED');

    // Editing the food afterwards must not change the stored snapshot.
    await Food.findByIdAndUpdate(dosa._id, { price: 9999 });
    const stored = await Order.findById(res.body.order.id);
    expect(stored.items[0].unitPrice).toBe(6000);
    expect(stored.total).toBe(16600);
  });

  it('rejects invalid address/phone with VALIDATION_ERROR and saves nothing', async () => {
    const agent = await customerAgent();

    const badAddress = await agent.post('/api/orders').send(
      validPayload({ deliveryAddress: { ...address, pincode: '123' } })
    );
    expect(badAddress.status).toBe(400);
    expect(badAddress.body.error.code).toBe('VALIDATION_ERROR');

    const badPhone = await agent.post('/api/orders').send(validPayload({ contactPhone: '123' }));
    expect(badPhone.status).toBe(400);
    expect(badPhone.body.error.code).toBe('VALIDATION_ERROR');

    expect(await Order.countDocuments()).toBe(0);
  });

  it('requires an integer expectedTotal', async () => {
    const agent = await customerAgent();
    const payload = validPayload();
    delete payload.expectedTotal;
    const res = await agent.post('/api/orders').send(payload);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(await Order.countDocuments()).toBe(0);
  });

  it('returns PRICE_CHANGED with the new total and saves nothing', async () => {
    const agent = await customerAgent();

    const wrongTotal = await agent.post('/api/orders').send(validPayload({ expectedTotal: 1 }));
    expect(wrongTotal.status).toBe(409);
    expect(wrongTotal.body.error.code).toBe('PRICE_CHANGED');
    expect(wrongTotal.body.error.details).toEqual({ newTotal: 16600 });
    expect(await Order.countDocuments()).toBe(0);

    // Price rises in the database after the client saw 16600.
    await Food.findByIdAndUpdate(dosa._id, { price: 7000 });
    const changed = await agent.post('/api/orders').send(validPayload());
    expect(changed.status).toBe(409);
    expect(changed.body.error.details).toEqual({ newTotal: 18700 });
    expect(await Order.countDocuments()).toBe(0);
  });

  it('still enforces cart rules on placement (below minimum, closed)', async () => {
    const agent = await customerAgent();

    const belowMin = await agent.post('/api/orders').send(
      validPayload({ items: [{ foodId: String(cheapBite._id), quantity: 1 }], expectedTotal: 7300 })
    );
    expect(belowMin.status).toBe(409);
    expect(belowMin.body.error.code).toBe('BELOW_MINIMUM_ORDER');

    const closedFood = await Food.findOne({ name: 'Closed Pasta' });
    const closed = await agent.post('/api/orders').send(
      validPayload({ restaurantId: String(closedRest._id), items: [{ foodId: String(closedFood._id), quantity: 1 }], expectedTotal: 15750 })
    );
    expect(closed.status).toBe(409);
    expect(closed.body.error.code).toBe('RESTAURANT_CLOSED');
    expect(await Order.countDocuments()).toBe(0);
  });

  it('requires a logged-in customer', async () => {
    const anon = await request(app).post('/api/orders').send(validPayload());
    expect(anon.status).toBe(401);

    const staffRes = await request(app)
      .post('/api/orders')
      .set('Cookie', await roleCookie('admin'))
      .send(validPayload());
    expect(staffRes.status).toBe(403);
    expect(staffRes.body.error.code).toBe('FORBIDDEN');
  });
});

describe('GET /api/orders/my and GET /api/orders/:id', () => {
  it('lists only the customer own orders, newest first, paginated', async () => {
    const me = await makeDirectUser('customer');
    const other = await makeDirectUser('customer');
    const first = await makeOrder({ user: me, restaurant: openRest });
    const second = await makeOrder({ user: me, restaurant: openRest });
    const third = await makeOrder({ user: me, restaurant: openRest });
    await makeOrder({ user: other, restaurant: openRest });

    const page1 = await request(app)
      .get('/api/orders/my?limit=2&page=1')
      .set('Cookie', cookieFor(me));
    expect(page1.status).toBe(200);
    expect(page1.body.total).toBe(3);
    expect(page1.body.data.map((o) => o.id)).toEqual([String(third._id), String(second._id)]);
    expect(first).toBeTruthy();

    const page2 = await request(app)
      .get('/api/orders/my?limit=2&page=2')
      .set('Cookie', cookieFor(me));
    expect(page2.body.data.map((o) => o.id)).toEqual([String(first._id)]);
  });

  it('does not treat /my as an order id (route order)', async () => {
    const me = await makeDirectUser('customer');
    const res = await request(app).get('/api/orders/my').set('Cookie', cookieFor(me));
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([]);
  });

  it('requires customer role for /my', async () => {
    const staff = await makeDirectUser('restaurant_staff', openRest._id);
    const res = await request(app).get('/api/orders/my').set('Cookie', cookieFor(staff));
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
  });

  it('returns the owner an order with its original snapshot after a price edit', async () => {
    const me = await makeDirectUser('customer');
    const order = await makeOrder({ user: me, restaurant: openRest });
    await Food.findByIdAndUpdate(dosa._id, { price: 9999 });

    const res = await request(app).get(`/api/orders/${order._id}`).set('Cookie', cookieFor(me));
    expect(res.status).toBe(200);
    expect(res.body.order.items[0].unitPrice).toBe(6000);
    expect(res.body.order.items[0].name).toBe('Neer Dosa');
    // Direct loads (no router state) must carry the real restaurant name.
    expect(res.body.order.restaurantName).toBe('Open Kitchen');
    // Regression: re-serializing the enriched plain object must keep the id.
    expect(res.body.order.id).toBe(String(order._id));
  });

  it('forbids another customer, staff of another restaurant; allows own staff and admin', async () => {
    const owner = await makeDirectUser('customer');
    const otherCustomer = await makeDirectUser('customer');
    const ownStaff = await makeDirectUser('restaurant_staff', openRest._id);
    const otherStaff = await makeDirectUser('restaurant_staff', otherRest._id);
    const admin = await makeDirectUser('admin');
    const order = await makeOrder({ user: owner, restaurant: openRest });

    const byOtherCustomer = await request(app).get(`/api/orders/${order._id}`).set('Cookie', cookieFor(otherCustomer));
    expect(byOtherCustomer.status).toBe(403);
    expect(byOtherCustomer.body.error.code).toBe('FORBIDDEN');

    const byOtherStaff = await request(app).get(`/api/orders/${order._id}`).set('Cookie', cookieFor(otherStaff));
    expect(byOtherStaff.status).toBe(403);

    const byOwnStaff = await request(app).get(`/api/orders/${order._id}`).set('Cookie', cookieFor(ownStaff));
    expect(byOwnStaff.status).toBe(200);

    const byAdmin = await request(app).get(`/api/orders/${order._id}`).set('Cookie', cookieFor(admin));
    expect(byAdmin.status).toBe(200);
  });

  it('returns 404 for a missing order and 400 for a malformed id', async () => {
    const me = await makeDirectUser('customer');
    const missing = await request(app)
      .get(`/api/orders/${new mongoose.Types.ObjectId()}`)
      .set('Cookie', cookieFor(me));
    expect(missing.status).toBe(404);
    expect(missing.body.error.code).toBe('NOT_FOUND');

    const malformed = await request(app).get('/api/orders/not-an-id').set('Cookie', cookieFor(me));
    expect(malformed.status).toBe(400);
    expect(malformed.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('requires authentication', async () => {
    const res = await request(app).get('/api/orders/my');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });
});

describe('PATCH /api/orders/:id/status', () => {
  const patchStatus = (orderId, user, status) =>
    request(app).patch(`/api/orders/${orderId}/status`).set('Cookie', cookieFor(user)).send({ status });

  it('walks an order through every allowed state as staff', async () => {
    const customer = await makeDirectUser('customer');
    const staff = await makeDirectUser('restaurant_staff', openRest._id);
    const order = await makeOrder({ user: customer, restaurant: openRest });

    for (const status of ['CONFIRMED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED']) {
      const res = await patchStatus(order._id, staff, status);
      expect(res.status).toBe(200);
      expect(res.body.order.status).toBe(status);
    }

    const stored = await Order.findById(order._id);
    expect(stored.statusHistory.map((h) => h.status)).toEqual([
      'PLACED', 'CONFIRMED', 'PREPARING', 'OUT_FOR_DELIVERY', 'DELIVERED',
    ]);
    expect(String(stored.statusHistory[1].by)).toBe(String(staff._id));
  });

  it('rejects skipped, backwards and terminal transitions with INVALID_TRANSITION', async () => {
    const customer = await makeDirectUser('customer');
    const staff = await makeDirectUser('restaurant_staff', openRest._id);
    const admin = await makeDirectUser('admin');
    const order = await makeOrder({ user: customer, restaurant: openRest });

    const skip = await patchStatus(order._id, staff, 'PREPARING');
    expect(skip.status).toBe(409);
    expect(skip.body.error.code).toBe('INVALID_TRANSITION');

    const same = await patchStatus(order._id, staff, 'PLACED');
    expect(same.status).toBe(409);
    expect(same.body.error.code).toBe('INVALID_TRANSITION');

    const delivered = await makeOrder({ user: customer, restaurant: openRest, status: 'DELIVERED' });
    const fromTerminal = await patchStatus(delivered._id, admin, 'CANCELLED');
    expect(fromTerminal.status).toBe(409);
    expect(fromTerminal.body.error.code).toBe('INVALID_TRANSITION');
  });

  it('lets a customer cancel only their own PLACED order', async () => {
    const owner = await makeDirectUser('customer');
    const stranger = await makeDirectUser('customer');
    const placed = await makeOrder({ user: owner, restaurant: openRest });
    const confirmed = await makeOrder({ user: owner, restaurant: openRest, status: 'CONFIRMED' });

    const cancelled = await patchStatus(placed._id, owner, 'CANCELLED');
    expect(cancelled.status).toBe(200);
    expect(cancelled.body.order.status).toBe('CANCELLED');

    const tooLate = await patchStatus(confirmed._id, owner, 'CANCELLED');
    expect(tooLate.status).toBe(403);
    expect(tooLate.body.error.code).toBe('FORBIDDEN');

    const forwardOrder = await makeOrder({ user: owner, restaurant: openRest });
    const forward = await patchStatus(forwardOrder._id, owner, 'CONFIRMED');
    expect(forward.status).toBe(403);

    const otherPlaced = await makeOrder({ user: owner, restaurant: openRest });
    const notMine = await patchStatus(otherPlaced._id, stranger, 'CANCELLED');
    expect(notMine.status).toBe(403);
  });

  it('lets staff cancel from CONFIRMED but not PREPARING; admin cancels any non-terminal', async () => {
    const customer = await makeDirectUser('customer');
    const staff = await makeDirectUser('restaurant_staff', openRest._id);
    const admin = await makeDirectUser('admin');

    const confirmed = await makeOrder({ user: customer, restaurant: openRest, status: 'CONFIRMED' });
    expect((await patchStatus(confirmed._id, staff, 'CANCELLED')).status).toBe(200);

    const preparing = await makeOrder({ user: customer, restaurant: openRest, status: 'PREPARING' });
    expect((await patchStatus(preparing._id, staff, 'CANCELLED')).status).toBe(403);
    expect((await patchStatus(preparing._id, admin, 'CANCELLED')).status).toBe(200);

    const out = await makeOrder({ user: customer, restaurant: openRest, status: 'OUT_FOR_DELIVERY' });
    expect((await patchStatus(out._id, admin, 'CANCELLED')).status).toBe(200);
  });

  it('forbids staff of another restaurant and anonymous callers', async () => {
    const customer = await makeDirectUser('customer');
    const otherStaff = await makeDirectUser('restaurant_staff', otherRest._id);
    const order = await makeOrder({ user: customer, restaurant: openRest });

    const forbidden = await patchStatus(order._id, otherStaff, 'CONFIRMED');
    expect(forbidden.status).toBe(403);
    expect(forbidden.body.error.code).toBe('FORBIDDEN');

    const anon = await request(app).patch(`/api/orders/${order._id}/status`).send({ status: 'CONFIRMED' });
    expect(anon.status).toBe(401);
  });

  it('validates the status value and the order id', async () => {
    const staff = await makeDirectUser('restaurant_staff', openRest._id);
    const badStatus = await patchStatus(new mongoose.Types.ObjectId(), staff, 'BOGUS');
    expect(badStatus.status).toBe(400);
    expect(badStatus.body.error.code).toBe('VALIDATION_ERROR');

    const missing = await patchStatus(new mongoose.Types.ObjectId(), staff, 'CONFIRMED');
    expect(missing.status).toBe(404);
    expect(missing.body.error.code).toBe('NOT_FOUND');
  });
});

describe('GET /api/orders/restaurant/:restaurantId', () => {
  it('lists own-restaurant orders for staff with status filter and pagination', async () => {
    const customer = await makeDirectUser('customer');
    const staff = await makeDirectUser('restaurant_staff', openRest._id);
    await makeOrder({ user: customer, restaurant: openRest, status: 'PLACED' });
    await makeOrder({ user: customer, restaurant: openRest, status: 'CONFIRMED' });
    await makeOrder({ user: customer, restaurant: otherRest, status: 'PLACED', food: otherFood });

    const all = await request(app)
      .get(`/api/orders/restaurant/${openRest._id}`)
      .set('Cookie', cookieFor(staff));
    expect(all.status).toBe(200);
    expect(all.body.total).toBe(2);

    const filtered = await request(app)
      .get(`/api/orders/restaurant/${openRest._id}?status=CONFIRMED`)
      .set('Cookie', cookieFor(staff));
    expect(filtered.body.total).toBe(1);
    expect(filtered.body.data[0].status).toBe('CONFIRMED');

    const paged = await request(app)
      .get(`/api/orders/restaurant/${openRest._id}?limit=1&page=2`)
      .set('Cookie', cookieFor(staff));
    expect(paged.body.total).toBe(2);
    expect(paged.body.data).toHaveLength(1);
  });

  it('forbids staff of another restaurant and customers; admin may list any', async () => {
    const customer = await makeDirectUser('customer');
    const otherStaff = await makeDirectUser('restaurant_staff', otherRest._id);
    const admin = await makeDirectUser('admin');

    const staffRes = await request(app)
      .get(`/api/orders/restaurant/${openRest._id}`)
      .set('Cookie', cookieFor(otherStaff));
    expect(staffRes.status).toBe(403);

    const customerRes = await request(app)
      .get(`/api/orders/restaurant/${openRest._id}`)
      .set('Cookie', cookieFor(customer));
    expect(customerRes.status).toBe(403);

    const adminMissing = await request(app)
      .get(`/api/orders/restaurant/${new mongoose.Types.ObjectId()}`)
      .set('Cookie', cookieFor(admin));
    expect(adminMissing.status).toBe(404);
    expect(adminMissing.body.error.code).toBe('NOT_FOUND');
  });

  it('is not swallowed by GET /api/orders/:id (route order)', async () => {
    const staff = await makeDirectUser('restaurant_staff', openRest._id);
    const res = await request(app)
      .get(`/api/orders/restaurant/${openRest._id}`)
      .set('Cookie', cookieFor(staff));
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('total');
  });
});
