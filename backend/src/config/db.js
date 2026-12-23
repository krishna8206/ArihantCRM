const mongoose = require('mongoose');
const env = require('./env');
const logger = require('./logger');

let cachedPromise = null;

async function connectDB(uri = env.mongoUri) {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!cachedPromise) {
    mongoose.set('strictQuery', true);
    cachedPromise = mongoose
      .connect(uri, {
        autoIndex: !env.isProduction,
      })
      .then((conn) => {
        logger.info('MongoDB connected successfully');
        return conn.connection;
      })
      .catch((err) => {
        cachedPromise = null;
        throw err;
      });
  }

  return cachedPromise;
}

async function disconnectDB() {
  cachedPromise = null;
  await mongoose.disconnect();
  logger.info('MongoDB disconnected');
}

module.exports = { connectDB, disconnectDB };
