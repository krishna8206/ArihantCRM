const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User.model');
const RefreshToken = require('../models/RefreshToken.model');
const AuditLog = require('../models/AuditLog.model');
const ApiError = require('../utils/ApiError');
const { MODULES } = require('../config/constants');
const { getEffectiveModulePermissions } = require('../middleware/rbac.middleware');

function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function parseDurationMs(expiresIn) {
  const match = /^(\d+)([smhd])$/.exec(String(expiresIn));
  if (!match) return 7 * 24 * 60 * 60 * 1000;
  const val = parseInt(match[1], 10);
  const unit = match[2];
  const multipliers = { s: 1000, m: 60000, h: 3600000, d: 86400000 };
  return val * multipliers[unit];
}

function buildEffectivePermissionsMap(user) {
  const result = {};
  Object.values(MODULES).forEach((mod) => {
    result[mod] = getEffectiveModulePermissions(user, mod);
  });
  return result;
}

function signAccessToken(user) {
  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role ? user.role.name : '',
    },
    env.jwt.accessSecret,
    { expiresIn: env.jwt.accessExpiresIn }
  );
}

async function issueTokenPair(user) {
  const accessToken = signAccessToken(user);
  const rawRefresh = crypto.randomBytes(48).toString('hex');
  const tokenHash = hashToken(rawRefresh);
  const expiresAt = new Date(Date.now() + parseDurationMs(env.jwt.refreshExpiresIn));

  await RefreshToken.create({
    user: user._id,
    tokenHash,
    expiresAt,
  });

  return { accessToken, refreshToken: rawRefresh };
}

async function login({ email, password, ipAddress }) {
  const user = await User.findOne({ email: email.toLowerCase() })
    .select('+password')
    .populate('role');

  if (!user || !(await user.comparePassword(password))) {
    throw new ApiError(401, 'Invalid email or password.');
  }
  if (!user.isActive) {
    throw new ApiError(403, 'Account is deactivated. Please contact your administrator.');
  }
  if (!user.role || !user.role.isActive) {
    throw new ApiError(403, 'Assigned role is inactive or missing.');
  }

  user.lastLoginAt = new Date();
  await user.save();

  const tokens = await issueTokenPair(user);

  await AuditLog.create({
    actor: user._id,
    module: MODULES.ADMIN,
    action: 'USER_LOGIN',
    entityId: user._id,
    ipAddress,
  });

  return {
    ...tokens,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      mobile: user.mobile,
      role: user.role.name,
      permissions: buildEffectivePermissionsMap(user),
    },
  };
}

async function refreshSession(rawRefreshToken) {
  const tokenHash = hashToken(rawRefreshToken);
  const existing = await RefreshToken.findOne({ tokenHash });

  if (!existing || existing.revokedAt || existing.expiresAt < new Date()) {
    throw new ApiError(401, 'Invalid or expired refresh token.');
  }

  const user = await User.findById(existing.user).populate('role');
  if (!user || !user.isActive || !user.role || !user.role.isActive) {
    throw new ApiError(403, 'User account or role is inactive.');
  }

  const newTokens = await issueTokenPair(user);
  existing.revokedAt = new Date();
  existing.replacedByTokenHash = hashToken(newTokens.refreshToken);
  await existing.save();

  return newTokens;
}

async function logout(rawRefreshToken, ipAddress = '') {
  if (!rawRefreshToken) return;
  const tokenHash = hashToken(rawRefreshToken);
  const tokenDoc = await RefreshToken.findOneAndUpdate(
    { tokenHash, revokedAt: null },
    { $set: { revokedAt: new Date() } },
    { new: true }
  );
  if (tokenDoc?.user) {
    await AuditLog.create({
      actor: tokenDoc.user,
      module: MODULES.ADMIN,
      action: 'USER_LOGOUT',
      entityId: tokenDoc.user,
      ipAddress,
    });
  }
}

async function changePassword(userId, currentPassword, newPassword, ipAddress = '') {
  const user = await User.findById(userId).select('+password');
  if (!user) throw new ApiError(404, 'User not found.');

  const valid = await user.comparePassword(currentPassword);
  if (!valid) throw new ApiError(400, 'Current password is incorrect.');

  user.password = newPassword;
  await user.save();

  // Revoke existing refresh tokens after password change
  await RefreshToken.updateMany({ user: user._id, revokedAt: null }, { $set: { revokedAt: new Date() } });

  await AuditLog.create({
    actor: user._id,
    module: MODULES.ADMIN,
    action: 'PASSWORD_CHANGED',
    entityId: user._id,
    details: { email: user.email },
    ipAddress,
  });
}

function getProfile(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    mobile: user.mobile,
    isActive: user.isActive,
    lastLoginAt: user.lastLoginAt,
    role: {
      id: user.role._id,
      name: user.role.name,
    },
    permissions: buildEffectivePermissionsMap(user),
  };
}

module.exports = {
  login,
  refreshSession,
  logout,
  changePassword,
  getProfile,
  buildEffectivePermissionsMap,
};
