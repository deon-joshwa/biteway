const path = require('path');
const fs = require('fs');
const express = require('express');
const mongoose = require('mongoose');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const env = require('./config/env');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const authRoutes = require('./routes/auth.routes');
const restaurantRoutes = require('./routes/restaurant.routes');
const foodRoutes = require('./routes/food.routes');
const orderRoutes = require('./routes/order.routes');
const adminRoutes = require('./routes/admin.routes');
const reviewRoutes = require('./routes/review.routes');
const couponRoutes = require('./routes/coupon.routes');
const uploadRoutes = require('./routes/upload.routes');

const app = express();

// Defaults plus https: images, so the production-served client can load
// its Unsplash catalogue photos (helmet's default img-src is self/data only).
app.use(
  helmet({
    contentSecurityPolicy: {
      useDefaults: true,
      directives: { imgSrc: ["'self'", 'data:', 'https:'] },
    },
  })
);
app.use(cors({ origin: env.clientOrigin, credentials: true }));
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

app.use('/api/auth', authRoutes);
app.use('/api/restaurants', restaurantRoutes);
app.use('/api/foods', foodRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/reviews', reviewRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api/uploads', uploadRoutes);

// Health check for platforms (Render): 200 only while MongoDB is connected.
app.get('/api/health', (req, res) => {
  if (mongoose.connection.readyState === 1) {
    return res.json({ ok: true });
  }
  return res.status(503).json({ ok: false });
});

// Production: serve the built React client from this same process.
// Dev is unchanged (Vite on 5173, NODE_ENV != production) and tests set
// NODE_ENV=test, so this block is inert outside production deploys.
const clientDist = path.join(__dirname, '../../client/dist');
const indexHtml = path.join(clientDist, 'index.html');
if (env.nodeEnv === 'production' && fs.existsSync(indexHtml)) {
  app.use(express.static(clientDist, { index: false }));
  app.get('*', (req, res, next) => {
    if (req.path === '/api' || req.path.startsWith('/api/') || req.path === '/favicon.ico') {
      return next();
    }
    return res.sendFile(indexHtml);
  });
}

app.use(notFound);
app.use(errorHandler);

module.exports = app;
