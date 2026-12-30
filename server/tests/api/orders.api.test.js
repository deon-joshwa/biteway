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
