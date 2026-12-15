const app = require('./app');
const env = require('./config/env');
const logger = require('./config/logger');
const { connectDB, disconnectDB } = require('./config/db');
const { startCronJobs, stopCronJobs } = require('./jobs');

let server;

async function bootstrap() {
  try {
    await connectDB();
    server = app.listen(env.port, () => {
      logger.info(`ArihantCRM Backend running on port ${env.port} (${env.nodeEnv})`);
      startCronJobs();
    });
  } catch (err) {
    logger.error('Failed to start server', err);
    process.exit(1);
  }
}

async function shutdown(signal) {
  logger.info(`Received ${signal}. Shutting down gracefully...`);
  stopCronJobs();
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await disconnectDB();
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

bootstrap();
