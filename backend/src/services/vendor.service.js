const Vendor = require('../models/Vendor.model');
const Order = require('../models/Order.model');
const ApiError = require('../utils/ApiError');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');

async function createVendor(payload, actorId) {
  return Vendor.create({ ...payload, createdBy: actorId });
}

async function listVendors(query = {}) {
  const { page, limit, skip, sort } = parsePagination(query, { sortBy: 'vendorName', sortOrder: 'asc' });
  const filter = {};

  if (query.search) {
    filter.$or = [
      { vendorName: { $regex: query.search, $options: 'i' } },
      { companyName: { $regex: query.search, $options: 'i' } },
      { mobileNumber: { $regex: query.search, $options: 'i' } },
    ];
  }
  if (query.isActive !== undefined) {
    filter.isActive = query.isActive === 'true' || query.isActive === true;
  }
  if (query.activityCategory) {
    filter.activityCategory = query.activityCategory;
  }

  const [vendors, total] = await Promise.all([
    Vendor.find(filter).sort(sort).skip(skip).limit(limit),
    Vendor.countDocuments(filter),
  ]);

  return { vendors, meta: buildPaginationMeta(total, page, limit) };
}

async function getVendorById(vendorId) {
  const vendor = await Vendor.findById(vendorId);
  if (!vendor) throw new ApiError(404, 'Vendor not found.');

  const orders = await Order.find({ assignedVendor: vendor._id, isDeleted: false })
    .sort({ orderDate: -1 })
    .limit(50);

  return { vendor, orders };
}

async function updateVendor(vendorId, payload) {
  const vendor = await Vendor.findByIdAndUpdate(vendorId, payload, {
    new: true,
    runValidators: true,
  });
  if (!vendor) throw new ApiError(404, 'Vendor not found.');
  return vendor;
}

module.exports = {
  createVendor,
  listVendors,
  getVendorById,
  updateVendor,
};
