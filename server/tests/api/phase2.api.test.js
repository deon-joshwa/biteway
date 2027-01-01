const request = require('supertest');
const { connectTestDb, clearDb, disconnectTestDb } = require('../helpers/testDb');
const app = require('../../src/app');
const Restaurant = require('../../src/models/Restaurant');
const Food = require('../../src/models/Food');
const User = require('../../src/models/User');
const Order = require('../../src/models/Order');
const { signToken } = require('../../src/services/authService');

let restaurant;
let food;
let counter = 0;

async function makeUser(role, restaurantId = null) {
  counter += 1;
  return User.create({
    name: `Phase2 ${role}`,
    email: `phase2-${role}-${counter}@example.com`,
    passwordHash: 'not-used-for-token-tests',
    phone: '9876543210',
    role,
    restaurantId,
  });
}

const cookieFor = (user) => `token=${signToken(user)}`;

const PNG_1X1 = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8Xw8AAwMCAO+ip1sAAAAASUVORK5CYII=',
  'base64'
);

async function makeOrder({ user, status = 'DELIVERED', total = 10000, rest = restaurant }) {
  counter += 1;
  return Order.create({
    orderNumber: `BW-P2-${String(counter).padStart(4, '0')}`,
    userId: user._id,
    restaurantId: rest._id,
    items: [{ foodId: food._id, name: food.name, unitPrice: total, quantity: 1, lineTotal: total }],
    deliveryAddress: { line: '12 Lalbagh Road', city: 'Mangaluru', pincode: '575003' },
    contactPhone: '9876543210',
    paymentMethod: 'COD',
    subtotal: total,
    deliveryFee: 0,
    tax: 0,
    discount: 0,
    total,
    status,
    statusHistory: [{ status, at: new Date(), by: user._id }],
  });
}

beforeAll(async () => {
  await connectTestDb();
});

beforeEach(async () => {
  await clearDb();
  restaurant = await Restaurant.create({
    name: 'Phase2 Kitchen', description: 'Phase two kitchen', cuisine: ['Indian'],
    address: 'Mangaluru', image: 'https://example.com/r.jpg', rating: 0, reviewCount: 0, isOpen: true, minOrder: 9900,
  });
  food = await Food.create({
    restaurantId: restaurant._id, name: 'Neer Dosa', description: 'Crepes', category: 'Breakfast', price: 6000,
    image: 'https://example.com/dosa.jpg', isVeg: true, isAvailable: true,
  });
});

afterAll(async () => {
  await disconnectTestDb();
});

describe('ETA / hours on restaurants', () => {
  it('accepts and returns etaMinutes/opensAt/closesAt on create', async () => {
    const admin = await makeUser('admin');
    const res = await request(app)
      .post('/api/restaurants')
      .set('Cookie', cookieFor(admin))
      .send({
        name: 'Timed Kitchen',
        description: 'Opens late',
        cuisine: ['Cafe'],
        address: 'Somewhere',
        image: 'https://example.com/t.jpg',
        etaMinutes: 45,
        opensAt: '09:00',
        closesAt: '21:30',
      });
    expect(res.status).toBe(201);
    expect(res.body.restaurant).toMatchObject({ etaMinutes: 45, opensAt: '09:00', closesAt: '21:30' });
  });

  it('rejects out-of-range eta and malformed times', async () => {
    const admin = await makeUser('admin');
    const base = {
      name: 'Bad Times', description: 'Bad', cuisine: ['Cafe'], address: 'Somewhere',
      image: 'https://example.com/t.jpg',
    };
    const badEta = await request(app)
      .post('/api/restaurants')
      .set('Cookie', cookieFor(admin))
      .send({ ...base, etaMinutes: 181 });
    expect(badEta.status).toBe(400);

    const badTime = await request(app)
      .post('/api/restaurants')
      .set('Cookie', cookieFor(admin))
      .send({ ...base, opensAt: '25:00' });
    expect(badTime.status).toBe(400);
    expect(badTime.body.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('POST /api/auth/change-password', () => {
  it('changes the password after verifying the current one; old password stops working', async () => {
    counter += 1;
    const email = `changepw${counter}@example.com`;
    const agent = request.agent(app);
    await agent.post('/api/auth/register').send({
      name: 'Change Me', email, password: 'password123', phone: '9876543210',
    });

    const wrongCurrent = await agent
      .post('/api/auth/change-password')
      .send({ currentPassword: 'not-the-password', newPassword: 'newpassword456' });
    expect(wrongCurrent.status).toBe(401);
    expect(wrongCurrent.body.error.code).toBe('INVALID_CREDENTIALS');

    const shortNew = await agent
      .post('/api/auth/change-password')
      .send({ currentPassword: 'password123', newPassword: 'short' });
    expect(shortNew.status).toBe(400);

    const same = await agent
      .post('/api/auth/change-password')
      .send({ currentPassword: 'password123', newPassword: 'password123' });
    expect(same.status).toBe(400);

    const changed = await agent
      .post('/api/auth/change-password')
      .send({ currentPassword: 'password123', newPassword: 'newpassword456' });
    expect(changed.status).toBe(200);
    expect(changed.body.user.email).toBe(email);

    const oldLogin = await request(app).post('/api/auth/login').send({ email, password: 'password123' });
    expect(oldLogin.status).toBe(401);
    const newLogin = await request(app).post('/api/auth/login').send({ email, password: 'newpassword456' });
    expect(newLogin.status).toBe(200);
  });

  it('requires authentication', async () => {
    const res = await request(app)
      .post('/api/auth/change-password')
      .send({ currentPassword: 'password123', newPassword: 'newpassword456' });
    expect(res.status).toBe(401);
  });
});

describe('GET /api/admin/stats', () => {
  it('aggregates totals, today, by-status and top restaurants (delivered revenue)', async () => {
    const admin = await makeUser('admin');
    const customer = await makeUser('customer');
    await makeOrder({ user: customer, status: 'DELIVERED', total: 10000 });
    await makeOrder({ user: customer, status: 'DELIVERED', total: 20000 });
    await makeOrder({ user: customer, status: 'PLACED', total: 5000 });
    const old = await makeOrder({ user: customer, status: 'DELIVERED', total: 7000 });
    await Order.collection.updateOne(
      { _id: old._id },
      { $set: { createdAt: new Date('2020-01-01T10:00:00Z') } }
    );

    const res = await request(app).get('/api/admin/stats').set('Cookie', cookieFor(admin));
    expect(res.status).toBe(200);
    expect(res.body.totals.orders).toBe(4);
    expect(res.body.totals.revenuePaise).toBe(37000);
    expect(res.body.totals.avgOrderValuePaise).toBe(Math.round(37000 / 3));
    expect(res.body.byStatus.DELIVERED).toBe(3);
    expect(res.body.byStatus.PLACED).toBe(1);
    expect(res.body.today.orders).toBe(3);
    expect(res.body.topRestaurants[0]).toMatchObject({ name: 'Phase2 Kitchen', revenuePaise: 37000 });

    const ranged = await request(app)
      .get('/api/admin/stats?from=2019-01-01T00:00:00Z&to=2021-01-01T00:00:00Z')
      .set('Cookie', cookieFor(admin));
    expect(ranged.body.totals.orders).toBe(1);
    expect(ranged.body.totals.revenuePaise).toBe(7000);
  });

  it('forbids non-admins', async () => {
    const customer = await makeUser('customer');
    const res = await request(app).get('/api/admin/stats').set('Cookie', cookieFor(customer));
    expect(res.status).toBe(403);
  });
});

describe('image uploads (GridFS)', () => {
  it('uploads an image as admin, serves it publicly, and accepts its path on a food', async () => {
    const admin = await makeUser('admin');

    const upload = await request(app)
      .post('/api/uploads/images')
      .set('Cookie', cookieFor(admin))
      .attach('image', PNG_1X1, { filename: 'dish.png', contentType: 'image/png' });
    expect(upload.status).toBe(201);
    expect(upload.body.image.url).toMatch(/^\/api\/uploads\/[a-f0-9]{24}$/);
    expect(upload.body.image.contentType).toBe('image/png');

    const fetched = await request(app).get(upload.body.image.url);
    expect(fetched.status).toBe(200);
    expect(fetched.headers['content-type']).toContain('image/png');
    expect(fetched.headers['content-length']).toBe(String(PNG_1X1.length));

    const createdFood = await request(app)
      .post('/api/foods')
      .set('Cookie', cookieFor(admin))
      .send({
        restaurantId: String(restaurant._id),
        name: 'Uploaded Dish',
        description: 'Uses an uploaded image',
        category: 'Main Course',
        price: 12000,
        image: upload.body.image.url,
        isVeg: true,
      });
    expect(createdFood.status).toBe(201);
    expect(createdFood.body.food.image).toBe(upload.body.image.url);
  });

  it('rejects non-image files and customer uploads', async () => {
    const admin = await makeUser('admin');
    const customer = await makeUser('customer');

    const textFile = await request(app)
      .post('/api/uploads/images')
      .set('Cookie', cookieFor(admin))
      .attach('image', Buffer.from('hello'), { filename: 'x.txt', contentType: 'text/plain' });
    expect(textFile.status).toBe(400);
    expect(textFile.body.error.code).toBe('VALIDATION_ERROR');

    const byCustomer = await request(app)
      .post('/api/uploads/images')
      .set('Cookie', cookieFor(customer))
      .attach('image', PNG_1X1, { filename: 'dish.png', contentType: 'image/png' });
    expect(byCustomer.status).toBe(403);
  });

  it('404s for a missing upload id', async () => {
    const res = await request(app).get('/api/uploads/665f1a2b3c4d5e6f7a8b9b99');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});
