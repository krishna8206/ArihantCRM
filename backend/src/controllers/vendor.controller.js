const vendorService = require('../services/vendor.service');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { MODULES } = require('../config/constants');
const { logActivity } = require('../utils/auditLogger');

const createVendor = asyncHandler(async (req, res) => {
  const vendor = await vendorService.createVendor(req.body, req.user._id);
  await logActivity({
    actor: req.user._id,
    module: MODULES.VENDORS,
    action: 'VENDOR_CREATED',
    entityId: vendor._id,
    details: { vendorName: vendor.vendorName, activityCategory: vendor.activityCategory },
    ipAddress: req.ip,
  });
  return ApiResponse.send(res, 201, vendor, 'Vendor created successfully');
});

const listVendors = asyncHandler(async (req, res) => {
  const { vendors, meta } = await vendorService.listVendors(req.query);
  return ApiResponse.send(res, 200, vendors, 'Vendors retrieved', meta);
});

const getVendorById = asyncHandler(async (req, res) => {
  const data = await vendorService.getVendorById(req.params.id);
  return ApiResponse.send(res, 200, data, 'Vendor details retrieved');
});

const updateVendor = asyncHandler(async (req, res) => {
  const vendor = await vendorService.updateVendor(req.params.id, req.body);
  await logActivity({
    actor: req.user._id,
    module: MODULES.VENDORS,
    action: 'VENDOR_UPDATED',
    entityId: vendor._id,
    details: { vendorName: vendor.vendorName },
    ipAddress: req.ip,
  });
  return ApiResponse.send(res, 200, vendor, 'Vendor updated successfully');
});

const getPurchaseBoard = asyncHandler(async (req, res) => {
  const board = await vendorService.getVendorPurchaseBoard(req.query);
  return ApiResponse.send(res, 200, board, 'Vendor purchase board retrieved');
});

module.exports = {
  createVendor,
  listVendors,
  getVendorById,
  updateVendor,
  getPurchaseBoard,
};
