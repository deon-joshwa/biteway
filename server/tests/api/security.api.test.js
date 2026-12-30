const request = require('supertest');
const { connectTestDb, disconnectTestDb } = require('../helpers/testDb');
const app = require('../../src/app');

beforeAll(async () => {
  await connectTestDb();
});

afterAll(async () => {
  await disconnectTestDb();
});

describe('security hardening', () => {
  it('serves helmet security headers', async () => {
    const res = await request(app).get('/api/restaurants');
    expect(res.status).toBe(200);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['content-security-policy']).toBeDefined();
  });

  it('allows the configured client origin with credentials', async () => {
    const res = await request(app)
      .get('/api/restaurants')
      .set('Origin', 'http://localhost:5173');
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:5173');
    expect(res.headers['access-control-allow-credentials']).toBe('true');
  });

  it('does not reflect disallowed origins', async () => {
    const res = await request(app)
      .get('/api/restaurants')
      .set('Origin', 'https://evil.example.com');
    expect(res.headers['access-control-allow-origin']).not.toBe('https://evil.example.com');
  });

  it('rejects bodies over 100kb with PAYLOAD_TOO_LARGE', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({
        name: 'x'.repeat(110000),
        email: 'big@example.com',
        password: 'password123',
        phone: '9876543210',
      });
    expect(res.status).toBe(413);
    expect(res.body.error.code).toBe('PAYLOAD_TOO_LARGE');
  });

  it('rejects malformed JSON with VALIDATION_ERROR', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .set('Content-Type', 'application/json')
      .send('{not json');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
  });
});
