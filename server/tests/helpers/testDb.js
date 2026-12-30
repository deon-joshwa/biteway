// Must be required BEFORE src/app and src/models in every API test file:
// it sets the environment they read at load time.
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-for-biteway-api-tests-only';
process.env.CLIENT_ORIGIN = 'http://localhost:5173';

const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

let mongoServer = null;

async function connectTestDb() {
  if (mongoose.connection.readyState === 1) return mongoose.connection;
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri('biteway-test');
  process.env.MONGODB_URI = uri;
  await mongoose.connect(uri);
  return mongoose.connection;
}

async function clearDb() {
  const collections = mongoose.connection.collections;
  for (const name of Object.keys(collections)) {
    await collections[name].deleteMany({});
  }
}

async function disconnectTestDb() {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
    mongoServer = null;
  }
}

module.exports = { connectTestDb, clearDb, disconnectTestDb };
