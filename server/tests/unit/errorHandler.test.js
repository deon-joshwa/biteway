const { ApiError, errorHandler } = require('../../src/middleware/errorHandler');

function mockRes() {
  return {
    statusCode: null,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
}

describe('errorHandler', () => {
  it('passes ApiError status, code, message and details through', () => {
    const res = mockRes();
    const err = new ApiError(409, 'INVALID_TRANSITION', 'Nope.', ['detail']);
    errorHandler(err, {}, res, () => {});
    expect(res.statusCode).toBe(409);
    expect(res.body).toEqual({
      error: { code: 'INVALID_TRANSITION', message: 'Nope.', details: ['detail'] },
    });
  });

  it('returns a generic 500 for unknown errors without leaking internals', () => {
    const res = mockRes();
    errorHandler(new Error('secret internal detail at /srv/app.js:42'), {}, res, () => {});
    expect(res.statusCode).toBe(500);
    expect(res.body.error.code).toBe('INTERNAL_ERROR');
    expect(res.body.error.message).toBe('Internal server error.');
    expect(JSON.stringify(res.body)).not.toContain('secret internal detail');
    expect(JSON.stringify(res.body)).not.toContain('/srv/app.js');
  });
});
