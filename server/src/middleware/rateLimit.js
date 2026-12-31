const rateLimit = require('express-rate-limit');

// 5 failed login attempts per 15 minutes, per IP and per email.
// Successful requests are not counted.
const loginRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => `${req.ip || 'unknown'}:${String((req.body && req.body.email) || '').trim().toLowerCase()}`,
  handler: (req, res) => {
    res.status(429).json({
      error: {
        code: 'RATE_LIMITED',
        message: 'Too many failed login attempts. Try again later.',
        details: [],
      },
    });
  },
});

module.exports = { loginRateLimiter };
