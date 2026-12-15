const Notification = require('../models/Notification.model');
const ApiError = require('../utils/ApiError');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');

async function createNotificationIfNew({
  recipient = null,
  type,
  title,
  message,
  entityType = null,
  entityId = null,
  dedupeKey = null,
}) {
  if (dedupeKey) {
    const exists = await Notification.findOne({ dedupeKey });
    if (exists) return exists;
  }

  return Notification.create({
    recipient,
    type,
    title,
    message,
    entityType,
    entityId,
    dedupeKey,
  });
}

async function listNotifications(user, query = {}) {
  const { page, limit, skip } = parsePagination(query);
  const isAdminRole = user.role && user.role.name === 'Admin';

  const filter = isAdminRole
    ? {}
    : {
        $or: [{ recipient: user._id }, { recipient: null }],
      };

  if (query.isRead !== undefined) {
    filter.isRead = query.isRead === 'true' || query.isRead === true;
  }
  if (query.type) {
    filter.type = query.type;
  }

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Notification.countDocuments(filter),
    Notification.countDocuments({ ...filter, isRead: false }),
  ]);

  return {
    notifications,
    unreadCount,
    meta: buildPaginationMeta(total, page, limit),
  };
}

async function markAsRead(notificationId, userId) {
  const notification = await Notification.findOneAndUpdate(
    {
      _id: notificationId,
      $or: [{ recipient: userId }, { recipient: null }],
    },
    { isRead: true, readAt: new Date() },
    { new: true }
  );
  if (!notification) throw new ApiError(404, 'Notification not found.');
  return notification;
}

async function markAllAsRead(userId) {
  const result = await Notification.updateMany(
    {
      $or: [{ recipient: userId }, { recipient: null }],
      isRead: false,
    },
    { $set: { isRead: true, readAt: new Date() } }
  );
  return { modifiedCount: result.modifiedCount };
}

module.exports = {
  createNotificationIfNew,
  listNotifications,
  markAsRead,
  markAllAsRead,
};
