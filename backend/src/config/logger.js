const { createLogger, format, transports } = require('winston');
const env = require('./env');

const logFormat = format.combine(
  format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  format.errors({ stack: true }),
  format.printf(({ timestamp, level, message, stack, ...meta }) => {
    const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
    return `[${timestamp}] ${level.toUpperCase()}: ${stack || message}${metaStr}`;
  })
);

const logger = createLogger({
  level: env.isProduction ? 'info' : 'debug',
  silent: env.isTest,
  format: logFormat,
  transports: [new transports.Console()],
});

module.exports = logger;
