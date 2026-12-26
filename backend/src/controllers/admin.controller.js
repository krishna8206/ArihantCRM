const adminService = require('../services/admin.service');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

const listUsers = asyncHandler(async (req, res) => {
  const { users, meta } = await adminService.listUsers(req.query);
  return ApiResponse.send(res, 200, users, 'Users retrieved', meta);
});

const createUser = asyncHandler(async (req, res) => {
  const user = await adminService.createUser(req.body, req.user._id);
  return ApiResponse.send(res, 201, user, 'User created successfully');
});

const updateUser = asyncHandler(async (req, res) => {
  const user = await adminService.updateUser(req.params.id, req.body, req.user._id);
  return ApiResponse.send(res, 200, user, 'User updated successfully');
});

const listRoles = asyncHandler(async (_req, res) => {
  const roles = await adminService.listRoles();
  return ApiResponse.send(res, 200, roles, 'Roles retrieved');
});

const createRole = asyncHandler(async (req, res) => {
  const role = await adminService.createRole(req.body, req.user._id);
  return ApiResponse.send(res, 201, role, 'Role created successfully');
});

const updateRole = asyncHandler(async (req, res) => {
  const role = await adminService.updateRole(req.params.id, req.body, req.user._id);
  return ApiResponse.send(res, 200, role, 'Role updated successfully');
});

const getSystemConfig = asyncHandler(async (_req, res) => {
  const config = await adminService.getSystemConfig();
  return ApiResponse.send(res, 200, config, 'System configuration retrieved');
});

const updateSystemConfig = asyncHandler(async (req, res) => {
  const config = await adminService.updateSystemConfig(req.body, req.user._id);
  return ApiResponse.send(res, 200, config, 'System configuration updated');
});

const sendTestEmail = asyncHandler(async (req, res) => {
  const result = await adminService.sendTestEmail(req.body.to, req.user._id);
  return ApiResponse.send(res, 200, result, 'Test email sent successfully');
});

const syncIndiaMart = asyncHandler(async (req, res) => {
  const result = await adminService.triggerIndiaMartSync(req.user._id);
  return ApiResponse.send(res, 200, result, 'IndiaMART sync completed');
});

const sendDailyReportNow = asyncHandler(async (req, res) => {
  const result = await adminService.triggerDailyReportNow(req.user._id);
  return ApiResponse.send(res, 200, result, 'Daily closing report emailed successfully');
});

const listAuditLogs = asyncHandler(async (req, res) => {
  const { logs, meta } = await adminService.listAuditLogs(req.query);
  return ApiResponse.send(res, 200, logs, 'Audit logs retrieved', meta);
});

module.exports = {
  listUsers,
  createUser,
  updateUser,
  listRoles,
  createRole,
  updateRole,
  getSystemConfig,
  updateSystemConfig,
  sendTestEmail,
  syncIndiaMart,
  sendDailyReportNow,
  listAuditLogs,
};
