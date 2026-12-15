const mongoose = require('mongoose');
const env = require('../config/env');
const logger = require('../config/logger');
const ApiError = require('../utils/ApiError');

function notFoundHandler(req, _res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

function errorHandler(err, req, res, _next) {
  let error = err;

  if (err instanceof mongoose.Error.CastError) {
    error = new ApiError(400, `Invalid identifier format for '${err.path}'.`);
  } else if (err instanceof mongoose.Error.ValidationError) {
    const messages = Object.values(err.errors).map((e) => e.message);
    error = new ApiError(400, 'Database validation failed', messages);
  } else if (err && err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    error = new ApiError(409, `Duplicate value for '${field}'. Record already exists.`);
  } else if (!(err instanceof ApiError)) {
    const statusCode = err.statusCode || 500;
    error = new ApiError(statusCode, err.message || 'Internal Server Error');
  }

  if (error.statusCode >= 500) {
    logger.error(`${req.method} ${req.originalUrl} -> ${error.message}`, { stack: err.stack });
  }

  const payload = {
    success: false,
    statusCode: error.statusCode,
    message: error.message,
    ...(error.errors && error.errors.length ? { errors: error.errors } : {}),
    ...(!env.isProduction && !env.isTest ? { stack: err.stack } : {}),
  };

  res.status(error.statusCode).json(payload);
}

module.exports = { notFoundHandler, errorHandler };
