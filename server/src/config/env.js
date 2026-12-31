const path = require('path');
const dotenv = require('dotenv');

// Repo-root .env holds the real secrets (see .env.example). Fall back to
// process.env (e.g. tests, CI) without overriding values already set.
dotenv.config({ path: path.join(__dirname, '../../../.env') });
dotenv.config();

function integerFromEnv(name, fallback) {
  const raw = process.env[name];
  if (raw === undefined || raw === '') return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isNaN(parsed) ? fallback : parsed;
}

module.exports = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: integerFromEnv('PORT', 5000),
  // In production there is no localhost fallback: a missing MONGODB_URI
  // must fail loudly at startup (server.js) instead of silently pointing
  // at a non-existent local database.
  mongoUri:
    process.env.MONGODB_URI ||
    (process.env.NODE_ENV === 'production' ? '' : 'mongodb://127.0.0.1:27017/biteway'),
  jwtSecret: process.env.JWT_SECRET || '',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  cookieName: 'token',
  jwtExpiresIn: '24h',
  bcryptCost: 12,
  money: {
    deliveryFeePaise: integerFromEnv('DELIVERY_FEE_PAISE', 4000),
    freeDeliveryThresholdPaise: integerFromEnv('FREE_DELIVERY_THRESHOLD_PAISE', 49900),
    taxPercent: integerFromEnv('TAX_PERCENT', 5),
    minOrderPaise: integerFromEnv('MIN_ORDER_PAISE', 9900),
  },
};
