const Order = require('../models/Order.model');
const notificationService = require('../services/notification.service');

async function runOrderDelayCheck() {
  const now = new Date();
  const delayedOrders = await Order.find({
    isDeleted: false,
    expectedDeliveryDate: { $lt: now },
    currentStatus: { $nin: ['Completed', 'Delivered', 'Cancelled'] },
  });

  const dateTag = now.toISOString().split('T')[0];

  for (const order of delayedOrders) {
    await notificationService.createNotificationIfNew({
      recipient: order.createdBy || null,
      type: 'ORDER_DELAYED',
      title: `Delayed Order: ${order.orderNumber}`,
      message: `Order for ${order.customerName} is past expected delivery date (${new Date(order.expectedDeliveryDate).toISOString().split('T')[0]}).`,
      entityType: 'Order',
      entityId: order._id,
      dedupeKey: `ORDER_DELAYED:${order._id}:${dateTag}`,
    });
  }
}

module.exports = { runOrderDelayCheck };
