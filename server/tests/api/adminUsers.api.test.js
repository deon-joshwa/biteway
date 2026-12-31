const request = require('supertest');
const mongoose = require('mongoose');
const { connectTestDb, clearDb, disconnectTestDb } = require('../helpers/testDb');
const app = require('../../src/app');
const Restaurant = require('../../src/models/Restaurant');
const User = require('../../src/models/User');
const { signToken } = require('../../src/services/authService');

let restaurant;
let counter = 0;

async function makeUser(role, restaurantId = null, overrides = {}) {
  counter += 1;
  return User.create({
    name: `User ${counter}`,
    email: `u${counter}@example.com`,
    passwordHash: 'not-used-for-token-tests',
    phone: '9876543210',
    role,
    restaurantId,
    ...overrides,
  });
}

function cookieFor(user) {
  return `token=${signToken(user)}`;
}

const staffPayload = (overrides = {}) => ({
  name: 'New Staff',
  email: 'newstaff@example.com',
  password: 'password123',
  phone: '9812345678',
  role: 'restaurant_staff',
  restaurantId: String(restaurant._id),
  ...overrides,
});

beforeAll(async () => {
  await connectTestDb();
});

beforeEach(async () => {
  await clearDb();
  restaurant = await Restaurant.create({
    name: 'Open Kitchen', description: 'Open', cuisine: ['South Indian'],
    address: 'Mangaluru', image: 'https://example.com/open.jpg', rating: 4.4, isOpen: true, minOrder: 9900,
  });
});

afterAll(async () => {
  await disconnectTestDb();
});

describe('POST /api/admin/users', () => {
  it('creates a staff account linked to a restaurant, and it can log in', async () => {
    const admin = await makeUser('admin');
    const res = await request(app)
      .post('/api/admin/users')
      .set('Cookie', cookieFor(admin))
      .send(staffPayload());

    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({
      email: 'newstaff@example.com',
      role: 'restaurant_staff',
      restaurantId: String(restaurant._id),
    });
    expect(res.body.user).not.toHaveProperty('passwordHash');
    expect(res.text).not.toContain('password123');

    const stored = await User.findOne({ email: 'newstaff@example.com' }).select('+passwordHash');
    expect(stored.passwordHash).toMatch(/^\$2[aby]\$12\$/);

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'newstaff@example.com', password: 'password123' });
    expect(login.status).toBe(200);
    expect(login.body.user.role).toBe('restaurant_staff');
  });

  it('creates an admin account with no restaurant link', async () => {
    const admin = await makeUser('admin');
    const res = await request(app)
      .post('/api/admin/users')
      .set('Cookie', cookieFor(admin))
      .send(staffPayload({ name: 'Second Admin', email: 'admin2@example.com', role: 'admin', restaurantId: undefined }));
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('admin');
    expect(res.body.user.restaurantId).toBeNull();
  });

  it('defaults role to restaurant_staff and requires restaurantId for staff', async () => {
    const admin = await makeUser('admin');
    const payload = staffPayload();
    delete payload.role;
    delete payload.restaurantId;
    const res = await request(app).post('/api/admin/users').set('Cookie', cookieFor(admin)).send(payload);
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('returns NOT_FOUND for a missing restaurant and EMAIL_TAKEN for duplicates', async () => {
    const admin = await makeUser('admin');

    const missingRestaurant = await request(app)
      .post('/api/admin/users')
      .set('Cookie', cookieFor(admin))
      .send(staffPayload({ restaurantId: String(new mongoose.Types.ObjectId()) }));
    expect(missingRestaurant.status).toBe(404);
    expect(missingRestaurant.body.error.code).toBe('NOT_FOUND');

    await request(app).post('/api/admin/users').set('Cookie', cookieFor(admin)).send(staffPayload());
    const duplicate = await request(app)
      .post('/api/admin/users')
      .set('Cookie', cookieFor(admin))
      .send(staffPayload({ name: 'Copy' }));
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error.code).toBe('EMAIL_TAKEN');
  });

  it('forbids customers and staff, and requires auth', async () => {
    const customer = await makeUser('customer');
    const staff = await makeUser('restaurant_staff', restaurant._id);

    const byCustomer = await request(app)
      .post('/api/admin/users')
      .set('Cookie', cookieFor(customer))
      .send(staffPayload({ email: 'a1@example.com' }));
    expect(byCustomer.status).toBe(403);

    const byStaff = await request(app)
      .post('/api/admin/users')
      .set('Cookie', cookieFor(staff))
      .send(staffPayload({ email: 'a2@example.com' }));
    expect(byStaff.status).toBe(403);

    const anon = await request(app).post('/api/admin/users').send(staffPayload({ email: 'a3@example.com' }));
    expect(anon.status).toBe(401);
  });
});

describe('GET /api/admin/users', () => {
  it('lists staff/admin accounts only, with role filter and pagination', async () => {
    const admin = await makeUser('admin');
    await makeUser('customer');
    await makeUser('restaurant_staff', restaurant._id);
    await makeUser('restaurant_staff', restaurant._id);

    const all = await request(app).get('/api/admin/users').set('Cookie', cookieFor(admin));
    expect(all.status).toBe(200);
    expect(all.body.total).toBe(3);
    expect(all.body.data.every((u) => u.role !== 'customer')).toBe(true);

    const staffOnly = await request(app)
      .get('/api/admin/users?role=restaurant_staff')
      .set('Cookie', cookieFor(admin));
    expect(staffOnly.body.total).toBe(2);

    const paged = await request(app)
      .get('/api/admin/users?limit=2&page=2')
      .set('Cookie', cookieFor(admin));
    expect(paged.body.data).toHaveLength(1);
  });

  it('forbids non-admins', async () => {
    const staff = await makeUser('restaurant_staff', restaurant._id);
    const res = await request(app).get('/api/admin/users').set('Cookie', cookieFor(staff));
    expect(res.status).toBe(403);
  });
});

describe('DELETE /api/admin/users/:id', () => {
  it('deletes a staff account and returns its snapshot', async () => {
    const admin = await makeUser('admin');
    const staff = await makeUser('restaurant_staff', restaurant._id);

    const res = await request(app)
      .delete(`/api/admin/users/${staff._id}`)
      .set('Cookie', cookieFor(admin));
    expect(res.status).toBe(200);
    expect(res.body.user.id).toBe(String(staff._id));
    expect(await User.findById(staff._id)).toBeNull();
  });

  it('refuses to delete your own account, customers, and missing users', async () => {
    const admin = await makeUser('admin');
    const customer = await makeUser('customer');

    const own = await request(app).delete(`/api/admin/users/${admin._id}`).set('Cookie', cookieFor(admin));
    expect(own.status).toBe(400);
    expect(own.body.error.code).toBe('VALIDATION_ERROR');

    const customerRes = await request(app)
      .delete(`/api/admin/users/${customer._id}`)
      .set('Cookie', cookieFor(admin));
    expect(customerRes.status).toBe(400);
    expect(customerRes.body.error.code).toBe('VALIDATION_ERROR');
    expect(await User.findById(customer._id)).toBeTruthy();

    const missing = await request(app)
      .delete(`/api/admin/users/${new mongoose.Types.ObjectId()}`)
      .set('Cookie', cookieFor(admin));
    expect(missing.status).toBe(404);
    expect(missing.body.error.code).toBe('NOT_FOUND');
  });
});
