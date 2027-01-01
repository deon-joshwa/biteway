const request = require('supertest');
const { connectTestDb, clearDb, disconnectTestDb } = require('../helpers/testDb');
const app = require('../../src/app');
const User = require('../../src/models/User');

let counter = 0;
function uniqueUser(prefix = 'user') {
  counter += 1;
  return {
    name: 'Test User',
    email: `${prefix}${counter}@example.com`,
    password: 'password123',
    phone: '9876543210',
  };
}

beforeAll(async () => {
  await connectTestDb();
});

beforeEach(async () => {
  await clearDb();
});

afterAll(async () => {
  await disconnectTestDb();
});

describe('POST /api/auth/register', () => {
  it('registers, sets an httpOnly cookie, and never returns password data', async () => {
    const payload = uniqueUser();
    const res = await request(app).post('/api/auth/register').send(payload);

    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe(payload.email);
    expect(res.body.user.role).toBe('customer');
    expect(res.body.user.restaurantId).toBeNull();
    expect(res.body.user.addresses).toEqual([]);
    expect(res.body.user).not.toHaveProperty('passwordHash');
    expect(res.body.user).not.toHaveProperty('password');
    expect(res.text).not.toContain('passwordHash');
    expect(res.text).not.toContain(payload.password);

    const cookies = res.headers['set-cookie'].join('; ');
    expect(cookies).toContain('token=');
    expect(cookies).toContain('HttpOnly');
    expect(cookies).toContain('SameSite=Lax');
  });

  it('stores a bcrypt hash with cost factor 12', async () => {
    const payload = uniqueUser();
    await request(app).post('/api/auth/register').send(payload);
    const stored = await User.findOne({ email: payload.email }).select('+passwordHash');
    expect(stored.passwordHash).toMatch(/^\$2[aby]\$12\$/);
    expect(stored.passwordHash).not.toContain(payload.password);
  });

  it('lowercases email so duplicates are detected case-insensitively', async () => {
    const payload = uniqueUser('Case');
    const first = await request(app).post('/api/auth/register').send(payload);
    expect(first.status).toBe(201);

    const second = await request(app)
      .post('/api/auth/register')
      .send({ ...payload, email: payload.email.toUpperCase() });
    expect(second.status).toBe(409);
    expect(second.body.error.code).toBe('EMAIL_TAKEN');
  });

  it('rejects a short password, bad phone and bad email with VALIDATION_ERROR', async () => {
    const shortPw = await request(app)
      .post('/api/auth/register')
      .send({ ...uniqueUser(), password: 'short' });
    expect(shortPw.status).toBe(400);
    expect(shortPw.body.error.code).toBe('VALIDATION_ERROR');

    const badPhone = await request(app)
      .post('/api/auth/register')
      .send({ ...uniqueUser(), phone: '12345' });
    expect(badPhone.status).toBe(400);
    expect(badPhone.body.error.code).toBe('VALIDATION_ERROR');

    const badEmail = await request(app)
      .post('/api/auth/register')
      .send({ ...uniqueUser(), email: 'not-an-email' });
    expect(badEmail.status).toBe(400);
    expect(badEmail.body.error.code).toBe('VALIDATION_ERROR');
  });
});

describe('POST /api/auth/login', () => {
  it('logs in with correct credentials and the cookie authenticates /me', async () => {
    const payload = uniqueUser('login');
    await request(app).post('/api/auth/register').send(payload);

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: payload.email, password: payload.password });
    expect(login.status).toBe(200);
    expect(login.body.user.email).toBe(payload.email);

    const me = await request(app).get('/api/auth/me').set('Cookie', login.headers['set-cookie']);
    expect(me.status).toBe(200);
    expect(me.body.user.email).toBe(payload.email);
  });

  it('returns the same generic error for unknown email and wrong password', async () => {
    const payload = uniqueUser('generic');
    await request(app).post('/api/auth/register').send(payload);

    const wrongPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: payload.email, password: 'wrong-password' });
    const unknownEmail = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: 'wrong-password' });

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body.error).toEqual(unknownEmail.body.error);
    expect(wrongPassword.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('rate limits after 5 failed attempts with RATE_LIMITED', async () => {
    const payload = uniqueUser('ratelimit');
    await request(app).post('/api/auth/register').send(payload);

    for (let attempt = 1; attempt <= 5; attempt += 1) {
      const res = await request(app)
        .post('/api/auth/login')
        .send({ email: payload.email, password: 'bad-password' });
      expect(res.status).toBe(401);
    }

    const sixth = await request(app)
      .post('/api/auth/login')
      .send({ email: payload.email, password: 'bad-password' });
    expect(sixth.status).toBe(429);
    expect(sixth.body.error.code).toBe('RATE_LIMITED');
  });
});

describe('GET/PATCH /api/auth/me and logout', () => {
  it('returns 200 with user: null when unauthenticated', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(200);
    expect(res.body.user).toBeNull();
  });

  it('returns 200 with user: null for garbage cookie token', async () => {
    const res = await request(app).get('/api/auth/me').set('Cookie', 'token=not-a-jwt');
    expect(res.status).toBe(200);
    expect(res.body.user).toBeNull();
  });

  it('updates name and phone via PATCH /me', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/register').send(uniqueUser('patch'));

    const res = await agent.patch('/api/auth/me').send({ name: 'New Name', phone: '9123456780' });
    expect(res.status).toBe(200);
    expect(res.body.user.name).toBe('New Name');
    expect(res.body.user.phone).toBe('9123456780');

    const bad = await agent.patch('/api/auth/me').send({ phone: '123' });
    expect(bad.status).toBe(400);
    expect(bad.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('logout returns 204, clears the cookie, and /me then returns user: null', async () => {
    const agent = request.agent(app);
    const registered = await agent.post('/api/auth/register').send(uniqueUser('logout'));
    expect(registered.status).toBe(201);

    const meBefore = await agent.get('/api/auth/me');
    expect(meBefore.status).toBe(200);
    expect(meBefore.body.user).not.toBeNull();

    const logout = await agent.post('/api/auth/logout');
    expect(logout.status).toBe(204);
    expect(logout.headers['set-cookie'].join('; ')).toContain('token=');

    const meAfter = await agent.get('/api/auth/me');
    expect(meAfter.status).toBe(200);
    expect(meAfter.body.user).toBeNull();
  });
});

describe('saved addresses', () => {
  const homeAddress = {
    label: 'Home',
    line: '12 Lalbagh Road',
    city: 'Mangaluru',
    pincode: '575003',
  };

  it('adds an address and returns it on the user', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/register').send(uniqueUser('addr'));

    const res = await agent.post('/api/auth/me/addresses').send(homeAddress);
    expect(res.status).toBe(201);
    expect(res.body.user.addresses).toHaveLength(1);
    expect(res.body.user.addresses[0]).toMatchObject(homeAddress);
    expect(typeof res.body.user.addresses[0].id).toBe('string');
  });

  it('rejects an invalid pincode', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/register').send(uniqueUser('pincode'));

    const res = await agent.post('/api/auth/me/addresses').send({ ...homeAddress, pincode: '123' });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('requires authentication', async () => {
    const res = await request(app).post('/api/auth/me/addresses').send(homeAddress);
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
  });

  it('allows at most 5 addresses and rejects the 6th', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/register').send(uniqueUser('maxaddr'));

    for (let i = 1; i <= 5; i += 1) {
      const res = await agent
        .post('/api/auth/me/addresses')
        .send({ ...homeAddress, label: `Addr ${i}` });
      expect(res.status).toBe(201);
    }

    const sixth = await agent
      .post('/api/auth/me/addresses')
      .send({ ...homeAddress, label: 'Addr 6' });
    expect(sixth.status).toBe(400);
    expect(sixth.body.error.code).toBe('VALIDATION_ERROR');
    expect(sixth.body.error.details.join(' ')).toContain('Maximum of 5');
  });

  it('deletes an address and 404s for a missing one', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/register').send(uniqueUser('deladdr'));

    const added = await agent.post('/api/auth/me/addresses').send(homeAddress);
    const addressId = added.body.user.addresses[0].id;

    const removed = await agent.delete(`/api/auth/me/addresses/${addressId}`);
    expect(removed.status).toBe(200);
    expect(removed.body.user.addresses).toHaveLength(0);

    const missing = await agent.delete(`/api/auth/me/addresses/${addressId}`);
    expect(missing.status).toBe(404);
    expect(missing.body.error.code).toBe('NOT_FOUND');
  });
});
