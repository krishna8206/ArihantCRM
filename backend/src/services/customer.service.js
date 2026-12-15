const Customer = require('../models/Customer.model');
const Order = require('../models/Order.model');
const LedgerAccount = require('../models/LedgerAccount.model');
const ApiError = require('../utils/ApiError');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');

async function createCustomer(payload, actorId) {
  return Customer.create({ ...payload, createdBy: actorId });
}

async function listCustomers(query = {}) {
  const { page, limit, skip, sort } = parsePagination(query, {
    sortBy: 'customerName',
    sortOrder: 'asc',
  });
  const filter = {};

  if (query.search) {
    filter.$or = [
      { customerName: { $regex: query.search, $options: 'i' } },
      { companyName: { $regex: query.search, $options: 'i' } },
      { mobileNumber: { $regex: query.search, $options: 'i' } },
      { email: { $regex: query.search, $options: 'i' } },
    ];
  }
  if (query.isActive !== undefined) {
    filter.isActive = query.isActive === 'true' || query.isActive === true;
  }

  const [customers, total] = await Promise.all([
    Customer.find(filter).sort(sort).skip(skip).limit(limit),
    Customer.countDocuments(filter),
  ]);

  return { customers, meta: buildPaginationMeta(total, page, limit) };
}

async function getCustomerById(customerId) {
  const customer = await Customer.findById(customerId).populate('linkedLead', 'leadName currentStage');
  if (!customer) throw new ApiError(404, 'Customer not found.');

  const nameRegex = new RegExp(`^${customer.customerName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i');

  const [orders, ledgerAccount] = await Promise.all([
    Order.find({
      isDeleted: false,
      $or: [
        { customerName: nameRegex },
        { 'contactInformation.mobileNumber': customer.mobileNumber },
      ],
    })
      .sort({ orderDate: -1 })
      .limit(25),
    LedgerAccount.findOne({
      accountType: 'Customer',
      $or: [{ accountName: nameRegex }, { mobileNumber: customer.mobileNumber }],
    }),
  ]);

  return { customer, orders, ledgerAccount };
}

async function updateCustomer(customerId, payload) {
  const customer = await Customer.findByIdAndUpdate(customerId, payload, {
    new: true,
    runValidators: true,
  });
  if (!customer) throw new ApiError(404, 'Customer not found.');
  return customer;
}

module.exports = {
  createCustomer,
  listCustomers,
  getCustomerById,
  updateCustomer,
};
