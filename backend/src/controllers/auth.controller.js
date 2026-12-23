const authService = require('../services/auth.service');
const adminService = require('../services/admin.service');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

const login = asyncHandler(async (req, res) => {
  const result = await authService.login({
    email: req.body.email,
    password: req.body.password,
    ipAddress: req.ip,
  });
  return ApiResponse.send(res, 200, result, 'Login successful');
});

const refresh = asyncHandler(async (req, res) => {
  const tokens = await authService.refreshSession(req.body.refreshToken);
  return ApiResponse.send(res, 200, tokens, 'Session refreshed');
});

const logout = asyncHandler(async (req, res) => {
  await authService.logout(req.body.refreshToken, req.ip);
  return ApiResponse.send(res, 200, null, 'Logged out successfully');
});

const getMe = asyncHandler(async (req, res) => {
  const profile = authService.getProfile(req.user);
  return ApiResponse.send(res, 200, profile, 'Profile fetched');
});

const getAppConfig = asyncHandler(async (_req, res) => {
  const config = await adminService.getSystemConfig();
  const publicConfig = { ...config };
  delete publicConfig.emailSettings;
  delete publicConfig.indiamartSettings;
  return ApiResponse.send(res, 200, publicConfig, 'Configuration fetched');
});

const changePassword = asyncHandler(async (req, res) => {
  await authService.changePassword(
    req.user._id,
    req.body.currentPassword,
    req.body.newPassword,
    req.ip
  );
  return ApiResponse.send(res, 200, null, 'Password updated successfully');
});

module.exports = {
  login,
  refresh,
  logout,
  getMe,
  getAppConfig,
  changePassword,
};
