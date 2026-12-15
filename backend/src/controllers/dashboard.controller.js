const dashboardService = require('../services/dashboard.service');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

const getDashboard = asyncHandler(async (_req, res) => {
  const data = await dashboardService.getConsolidatedDashboard();
  return ApiResponse.send(res, 200, data, 'Consolidated dashboard retrieved');
});

const getRecentActivity = asyncHandler(async (_req, res) => {
  const data = await dashboardService.getRecentActivity();
  return ApiResponse.send(res, 200, data, 'Recent activity retrieved');
});

module.exports = {
  getDashboard,
  getRecentActivity,
};
