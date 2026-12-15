const orderService = require('../services/order.service');
const ApiResponse = require('../utils/ApiResponse');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { MODULES } = require('../config/constants');
const { logActivity } = require('../utils/auditLogger');

const createOrder = asyncHandler(async (req, res) => {
  const order = await orderService.createOrder(req.body, req.user._id);
  await logActivity({
    actor: req.user._id,
    module: MODULES.ORDERS,
    action: 'ORDER_CREATED',
    entityId: order._id,
    details: { orderNumber: order.orderNumber, customerName: order.customerName, orderValue: order.orderValue },
    ipAddress: req.ip,
  });
  return ApiResponse.send(res, 201, order, 'Order created successfully');
});

const listOrders = asyncHandler(async (req, res) => {
  const { orders, meta } = await orderService.listOrders(req.query);
  return ApiResponse.send(res, 200, orders, 'Orders retrieved', meta);
});

const getOrderById = asyncHandler(async (req, res) => {
  const order = await orderService.getOrderById(req.params.id);
  return ApiResponse.send(res, 200, order, 'Order details retrieved');
});

const updateOrder = asyncHandler(async (req, res) => {
  const order = await orderService.updateOrder(req.params.id, req.body);
  await logActivity({
    actor: req.user._id,
    module: MODULES.ORDERS,
    action: 'ORDER_UPDATED',
    entityId: order._id,
    details: { orderNumber: order.orderNumber, customerName: order.customerName },
    ipAddress: req.ip,
  });
  return ApiResponse.send(res, 200, order, 'Order updated successfully');
});

const updateOrderStatus = asyncHandler(async (req, res) => {
  const order = await orderService.updateOrderStatus(req.params.id, req.body);
  await logActivity({
    actor: req.user._id,
    module: MODULES.ORDERS,
    action: 'ORDER_STATUS_CHANGED',
    entityId: order._id,
    details: { orderNumber: order.orderNumber, status: order.currentStatus },
    ipAddress: req.ip,
  });
  return ApiResponse.send(res, 200, order, 'Order status updated');
});

const deleteOrder = asyncHandler(async (req, res) => {
  await orderService.deleteOrder(req.params.id);
  await logActivity({
    actor: req.user._id,
    module: MODULES.ORDERS,
    action: 'ORDER_DELETED',
    entityId: req.params.id,
    ipAddress: req.ip,
  });
  return ApiResponse.send(res, 200, null, 'Order deleted successfully');
});

const getOrderMonitoringSummary = asyncHandler(async (_req, res) => {
  const summary = await orderService.getOrderMonitoringSummary();
  return ApiResponse.send(res, 200, summary, 'Order monitoring summary retrieved');
});

const bulkImportOrders = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'Please upload an Excel (.xlsx/.xls) or CSV file.');
  }
  const result = await orderService.bulkImportOrders(
    req.file.buffer,
    req.file.originalname,
    req.user._id
  );
  await logActivity({
    actor: req.user._id,
    module: MODULES.ORDERS,
    action: 'ORDERS_BULK_IMPORTED',
    details: { fileName: req.file.originalname, imported: result?.importedCount ?? result?.createdCount ?? 0 },
    ipAddress: req.ip,
  });
  return ApiResponse.send(res, 201, result, 'Bulk order import processed');
});

const exportOrdersExcel = asyncHandler(async (req, res) => {
  const buffer = await orderService.exportOrdersExcel(req.query);
  await logActivity({
    actor: req.user._id,
    module: MODULES.ORDERS,
    action: 'ORDERS_EXPORTED',
    details: { format: 'excel' },
    ipAddress: req.ip,
  });
  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  res.setHeader('Content-Disposition', 'attachment; filename="arihant-orders.xlsx"');
  return res.status(200).send(Buffer.from(buffer));
});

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
