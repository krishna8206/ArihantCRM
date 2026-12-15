const express = require('express');
const notificationController = require('../../controllers/notification.controller');
const { authenticate } = require('../../middleware/auth.middleware');
const { authorize } = require('../../middleware/rbac.middleware');
const { MODULES, PERMISSIONS } = require('../../config/constants');

const router = express.Router();

router.use(authenticate);

router.get(
  '/',
  authorize(MODULES.NOTIFICATIONS, PERMISSIONS.VIEW),
  notificationController.listNotifications
);
router.patch(
  '/read-all',
  authorize(MODULES.NOTIFICATIONS, PERMISSIONS.EDIT),
  notificationController.markAllAsRead
);
router.patch(
  '/:id/read',
  authorize(MODULES.NOTIFICATIONS, PERMISSIONS.EDIT),
  notificationController.markAsRead
);

module.exports = router;
