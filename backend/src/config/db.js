const mongoose = require('mongoose');
const env = require('./env');
const logger = require('./logger');

async function connectDB(uri = env.mongoUri) {
  mongoose.set('strictQuery', true);
  await mongoose.connect(uri, {
    autoIndex: !env.isProduction,
  });
  logger.info('MongoDB connected successfully');
  return mongoose.connection;
}

async function disconnectDB() {
  await mongoose.disconnect();
  logger.info('MongoDB disconnected');
}

module.exports = { connectDB, disconnectDB };
