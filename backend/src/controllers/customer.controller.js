const customerService = require('../services/customer.service');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { MODULES } = require('../config/constants');
const { logActivity } = require('../utils/auditLogger');

const createCustomer = asyncHandler(async (req, res) => {
  const customer = await customerService.createCustomer(req.body, req.user._id);
  await logActivity({
    actor: req.user._id,
    module: MODULES.CUSTOMERS,
    action: 'CUSTOMER_CREATED',
    entityId: customer._id,
    details: { customerName: customer.customerName, companyName: customer.companyName },
    ipAddress: req.ip,
  });
  return ApiResponse.send(res, 201, customer, 'Customer created successfully');
});

const listCustomers = asyncHandler(async (req, res) => {
  const { customers, meta } = await customerService.listCustomers(req.query);
  return ApiResponse.send(res, 200, customers, 'Customers retrieved', meta);
});

const getCustomerById = asyncHandler(async (req, res) => {
  const data = await customerService.getCustomerById(req.params.id);
  return ApiResponse.send(res, 200, data, 'Customer details retrieved');
});

const updateCustomer = asyncHandler(async (req, res) => {
  const customer = await customerService.updateCustomer(req.params.id, req.body);
  await logActivity({
    actor: req.user._id,
    module: MODULES.CUSTOMERS,
    action: 'CUSTOMER_UPDATED',
    entityId: customer._id,
    details: { customerName: customer.customerName, status: customer.status },
    ipAddress: req.ip,
  });
  return ApiResponse.send(res, 200, customer, 'Customer updated successfully');
});

module.exports = {
  createCustomer,
  listCustomers,
  getCustomerById,
  updateCustomer,
};
