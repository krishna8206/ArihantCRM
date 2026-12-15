const notificationService = require('../services/notification.service');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');

const listNotifications = asyncHandler(async (req, res) => {
  const { notifications, unreadCount, meta } = await notificationService.listNotifications(
    req.user,
    req.query
  );
  return ApiResponse.send(
    res,
    200,
    { notifications, unreadCount },
    'Notifications retrieved',
    meta
  );
});

const markAsRead = asyncHandler(async (req, res) => {
  const notification = await notificationService.markAsRead(req.params.id, req.user._id);
  return ApiResponse.send(res, 200, notification, 'Notification marked as read');
});

const markAllAsRead = asyncHandler(async (req, res) => {
  const result = await notificationService.markAllAsRead(req.user._id);
  return ApiResponse.send(res, 200, result, 'All notifications marked as read');
});

module.exports = {
  listNotifications,
  markAsRead,
  markAllAsRead,
};
