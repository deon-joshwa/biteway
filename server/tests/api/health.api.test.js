const request = require('supertest');
const { connectTestDb, disconnectTestDb } = require('../helpers/testDb');
const app = require('../../src/app');

beforeAll(async () => {
  await connectTestDb();
});

afterAll(async () => {
  await disconnectTestDb();
});

describe('GET /api/health', () => {
  it('returns 200 { ok: true } when the database is connected', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true });
  });
});
