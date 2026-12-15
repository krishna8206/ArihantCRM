const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User.model');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const authenticate = asyncHandler(async (req, _res, next) => {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    throw new ApiError(401, 'Authentication required. Missing Bearer token.');
  }

  const token = authHeader.slice(7).trim();
  let decoded;
  try {
    decoded = jwt.verify(token, env.jwt.accessSecret);
  } catch {
    throw new ApiError(401, 'Invalid or expired access token.');
  }

  const user = await User.findById(decoded.sub).populate('role');
  if (!user) {
    throw new ApiError(401, 'User account no longer exists.');
  }
  if (!user.isActive) {
    throw new ApiError(403, 'User account is deactivated. Contact administrator.');
  }
  if (!user.role || !user.role.isActive) {
    throw new ApiError(403, 'Assigned role is inactive or missing.');
  }

  req.user = user;
  next();
});

module.exports = { authenticate };
