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

async function getVendorPurchaseBoard(query = {}) {
  const filter = {
    isDeleted: false,
    assignedVendor: { $ne: null },
  };

  if (query.includeClosed !== 'true') {
    filter.currentStatus = { $nin: ['Delivered', 'Cancelled'] };
  }

  if (query.vendorOrderStatus) {
    if (query.vendorOrderStatus === 'Not Purchased') {
      filter.vendorOrderStatus = { $in: ['Not Purchased', '', null] };
    } else {
      filter.vendorOrderStatus = query.vendorOrderStatus;
    }
  }

  const orders = await Order.find(filter)
    .populate('assignedVendor', 'vendorName companyName activityCategory mobileNumber')
    .sort({ orderDate: -1 })
    .lean();

  const searchTerm = String(query.search || '').trim().toLowerCase();
  const vendorMap = new Map();

  for (const order of orders) {
    const v = order.assignedVendor;
    if (!v || !v._id) continue;

    if (searchTerm) {
      const hay = [
        v.vendorName,
        v.companyName,
        order.customerName,
        order.productOrServiceDetails,
        order.orderNumber,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      if (!hay.includes(searchTerm)) continue;
    }

    const key = String(v._id);
    if (!vendorMap.has(key)) {
      vendorMap.set(key, {
        vendorId: v._id,
        vendorName: v.vendorName,
        companyName: v.companyName || '',
        activityCategory: v.activityCategory || '',
        mobileNumber: v.mobileNumber || '',
        items: [],
      });
    }

    vendorMap.get(key).items.push({
      _id: order._id,
      orderNumber: order.orderNumber,
      customerName: order.customerName,
      productOrServiceDetails: order.productOrServiceDetails,
      quantity: order.quantity ?? 0,
      purchaseQuantity: order.purchaseQuantity ?? 0,
      stockQuantity: order.stockQuantity ?? 0,
      vendorOrderStatus: order.vendorOrderStatus || 'Not Purchased',
      currentStatus: order.currentStatus,
      expectedDeliveryDate: order.expectedDeliveryDate || null,
    });
  }

  return Array.from(vendorMap.values()).sort((a, b) =>
    a.vendorName.localeCompare(b.vendorName)
  );
}

module.exports = {
  createVendor,
  listVendors,
  getVendorById,
  updateVendor,
  getVendorPurchaseBoard,
};
