const env = require('./config/env');
const { connectDb } = require('./config/db');
const app = require('./app');

async function start() {
  if (!env.jwtSecret) {
    throw new Error('JWT_SECRET is not set. Copy .env.example to .env and set a long random JWT_SECRET.');
  }
  if (env.nodeEnv === 'production' && !env.mongoUri) {
    throw new Error('MONGODB_URI is not set. Set the MongoDB connection string in the environment (see .env.example).');
  }
  await connectDb();
  const server = app.listen(env.port, () => {
    console.log(`BiteWay API listening on port ${env.port}`);
  });
  return server;
}

if (require.main === module) {
  start().catch((err) => {
    console.error(err && err.stack ? err.stack : err);
    process.exit(1);
  });
}

module.exports = { start };
