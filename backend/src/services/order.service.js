const Order = require('../models/Order.model');
const Vendor = require('../models/Vendor.model');
const SystemConfig = require('../models/SystemConfig.model');
const ApiError = require('../utils/ApiError');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const { parseSpreadsheetBuffer, buildExcelBuffer } = require('../utils/excelHandler');

async function getConfig() {
  let config = await SystemConfig.findOne({ singletonKey: 'GLOBAL' });
  if (!config) {
    config = await SystemConfig.create({ singletonKey: 'GLOBAL' });
  }
  return config;
}

async function generateOrderNumber() {
  const prefix = `ORD-${new Date().getFullYear()}`;
  const count = await Order.countDocuments({ orderNumber: { $regex: `^${prefix}` } });
  return `${prefix}-${String(count + 1).padStart(4, '0')}`;
}

async function createOrder(payload, actorId) {
  const config = await getConfig();
  const currentStatus = payload.currentStatus || config.orderStatuses[0];
  if (!config.orderStatuses.includes(currentStatus)) {
    throw new ApiError(400, `Invalid order status '${currentStatus}'.`);
  }

  if (payload.assignedVendor) {
    const vendor = await Vendor.findById(payload.assignedVendor);
    if (!vendor) throw new ApiError(404, 'Assigned vendor not found.');
  }

  const orderNumber = payload.orderNumber || (await generateOrderNumber());
  const pricing = payload.pricingInformation || {};
  if (!pricing.totalAmount && pricing.unitPrice && payload.quantity) {
    pricing.totalAmount = Number((pricing.unitPrice * payload.quantity).toFixed(2));
  }

  return Order.create({
    ...payload,
    orderNumber,
    currentStatus,
    vendorOrderStatus:
      payload.vendorOrderStatus || (payload.assignedVendor ? 'Not Purchased' : ''),
    pricingInformation: pricing,
    createdBy: actorId,
  });
}

function buildOrderFilter(query = {}) {
  const filter = { isDeleted: false };

  if (query.search) {
    filter.$or = [
      { orderNumber: { $regex: query.search, $options: 'i' } },
      { customerName: { $regex: query.search, $options: 'i' } },
      { companyDetails: { $regex: query.search, $options: 'i' } },
      { productOrServiceDetails: { $regex: query.search, $options: 'i' } },
    ];
  }
  if (query.status) filter.currentStatus = query.status;
  if (query.vendorId) filter.assignedVendor = query.vendorId;
  if (query.delayedOnly === 'true') {
    filter.expectedDeliveryDate = { $lt: new Date() };
    filter.currentStatus = { $nin: ['Completed', 'Delivered', 'Cancelled'] };
  }
  if (query.startDate || query.endDate) {
    filter.orderDate = {};
    if (query.startDate) filter.orderDate.$gte = new Date(query.startDate);
    if (query.endDate) filter.orderDate.$lte = new Date(query.endDate);
  }

  return filter;
}

async function listOrders(query = {}) {
  const { page, limit, skip, sort } = parsePagination(query, { sortBy: 'orderDate' });
  const filter = buildOrderFilter(query);

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate('assignedVendor', 'vendorName companyName mobileNumber')
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Order.countDocuments(filter),
  ]);

  return { orders, meta: buildPaginationMeta(total, page, limit) };
}

async function getOrderById(orderId) {
  const order = await Order.findOne({ _id: orderId, isDeleted: false })
    .populate('assignedVendor', 'vendorName companyName mobileNumber email')
    .populate('linkedLead', 'leadName companyName currentStage')
    .populate('createdBy', 'name email');

  if (!order) throw new ApiError(404, 'Order not found.');
  return order;
}

async function updateOrder(orderId, payload) {
  const order = await Order.findOne({ _id: orderId, isDeleted: false });
  if (!order) throw new ApiError(404, 'Order not found.');

  if (payload.currentStatus) {
    const config = await getConfig();
    if (!config.orderStatuses.includes(payload.currentStatus)) {
      throw new ApiError(400, `Invalid order status '${payload.currentStatus}'.`);
    }
  }
  if (payload.assignedVendor) {
    const vendor = await Vendor.findById(payload.assignedVendor);
    if (!vendor) throw new ApiError(404, 'Assigned vendor not found.');
  }

  Object.assign(order, payload);
  if (payload.currentStatus === 'Delivered' && !order.deliveredAt) {
    order.deliveredAt = new Date();
  }
  await order.save();
  return order;
}

async function updateOrderStatus(orderId, { status, internalRemarks }) {
  const config = await getConfig();
  if (!config.orderStatuses.includes(status)) {
    throw new ApiError(400, `Invalid order status '${status}'.`);
  }

  const order = await Order.findOne({ _id: orderId, isDeleted: false });
  if (!order) throw new ApiError(404, 'Order not found.');

  order.currentStatus = status;
  if (internalRemarks !== undefined) order.internalRemarks = internalRemarks;
  if (status === 'Delivered' && !order.deliveredAt) {
    order.deliveredAt = new Date();
  }
  await order.save();
  return order;
}

async function deleteOrder(orderId) {
  const order = await Order.findOneAndUpdate(
    { _id: orderId, isDeleted: false },
    { isDeleted: true },
    { new: true }
  );
  if (!order) throw new ApiError(404, 'Order not found.');
  return order;
}

async function getOrderMonitoringSummary() {
  const config = await getConfig();
  const now = new Date();

  const [statusCounts, delayedOrders] = await Promise.all([
    Order.aggregate([
      { $match: { isDeleted: false } },
      { $group: { _id: '$currentStatus', count: { $sum: 1 } } },
    ]),
    Order.find({
      isDeleted: false,
      expectedDeliveryDate: { $lt: now },
      currentStatus: { $nin: ['Completed', 'Delivered', 'Cancelled'] },
    })
      .select('orderNumber customerName expectedDeliveryDate currentStatus assignedVendor')
      .populate('assignedVendor', 'vendorName')
      .sort({ expectedDeliveryDate: 1 })
      .limit(100),
  ]);

  const statusBreakdown = config.orderStatuses.map((st) => {
    const found = statusCounts.find((s) => s._id === st);
    return { status: st, count: found ? found.count : 0 };
  });

  return {
    statusBreakdown,
    delayedCount: delayedOrders.length,
    delayedOrders,
  };
}

async function bulkImportOrders(fileBuffer, originalName, actorId) {
  const rows = await parseSpreadsheetBuffer(fileBuffer, originalName);
  if (!rows.length) {
    throw new ApiError(400, 'Uploaded spreadsheet contains no valid data rows.');
  }

  const config = await getConfig();
  let importedCount = 0;
  const errors = [];

  for (const { rowNumber, data } of rows) {
    const customerName = String(data.customer_name || data.customer || '').trim();
    const mobileNumber = String(data.mobile_number || data.mobile || data.phone || '').trim();
    const product = String(data.product_or_service_details || data.product || data.service || '').trim();
    const quantity = Number(data.quantity || 1);

    if (!customerName || !mobileNumber || !product) {
      errors.push({
        rowNumber,
        message: 'customer_name, mobile_number, and product_or_service_details are required.',
      });
      continue;
    }

    const orderNumber = String(data.order_number || '').trim() || (await generateOrderNumber());
    const status = config.orderStatuses.includes(data.current_status || data.status)
      ? data.current_status || data.status
      : config.orderStatuses[0];

    await Order.create({
      orderNumber,
      customerName,
      companyDetails: String(data.company_details || data.company || '').trim(),
      contactInformation: {
        mobileNumber,
        email: String(data.email || '').trim().toLowerCase(),
        address: String(data.address || '').trim(),
      },
      productOrServiceDetails: product,
      quantity: Number.isNaN(quantity) ? 1 : quantity,
      pricingInformation: {
        unitPrice: Number(data.unit_price || 0) || 0,
        totalAmount: Number(data.total_amount || 0) || 0,
        currency: 'INR',
      },
      orderDescription: String(data.order_description || '').trim(),
      currentStatus: status,
      internalRemarks: String(data.internal_remarks || data.remarks || '').trim(),
      createdBy: actorId,
    });
    importedCount += 1;
  }

  return {
    totalRows: rows.length,
    importedCount,
    failedCount: errors.length,
    errors,
  };
}

async function exportOrdersExcel(query) {
  const filter = buildOrderFilter(query);
  const orders = await Order.find(filter)
    .populate('assignedVendor', 'vendorName')
    .sort({ orderDate: -1 })
    .lean();

  return buildExcelBuffer({
    sheetName: 'Orders',
    columns: [
      { header: 'Order Number', key: 'orderNumber', width: 18 },
      { header: 'Customer Name', key: 'customerName', width: 22 },
      { header: 'Mobile', key: 'mobile', width: 16 },
      { header: 'Product / Service', key: 'productOrServiceDetails', width: 28 },
      { header: 'Quantity', key: 'quantity', width: 12 },
      { header: 'Total Amount', key: 'totalAmount', width: 16 },
      { header: 'Vendor', key: 'vendorName', width: 20 },
      { header: 'Status', key: 'currentStatus', width: 18 },
      { header: 'Order Date', key: 'orderDate', width: 16 },
      { header: 'Expected Delivery', key: 'expectedDeliveryDate', width: 18 },
    ],
    rows: orders.map((o) => ({
      orderNumber: o.orderNumber,
      customerName: o.customerName,
      mobile: o.contactInformation ? o.contactInformation.mobileNumber : '',
      productOrServiceDetails: o.productOrServiceDetails,
      quantity: o.quantity,
      totalAmount: o.pricingInformation ? o.pricingInformation.totalAmount : 0,
      vendorName: o.assignedVendor ? o.assignedVendor.vendorName : '',
      currentStatus: o.currentStatus,
      orderDate: o.orderDate ? new Date(o.orderDate).toISOString().split('T')[0] : '',
      expectedDeliveryDate: o.expectedDeliveryDate
        ? new Date(o.expectedDeliveryDate).toISOString().split('T')[0]
        : '',
    })),
  });
}

module.exports = {
  createOrder,
  listOrders,
  getOrderById,
  updateOrder,
  updateOrderStatus,
  deleteOrder,
  getOrderMonitoringSummary,
  bulkImportOrders,
  exportOrdersExcel,
};
