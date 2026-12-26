const express = require('express');
const adminController = require('../../controllers/admin.controller');
const { authenticate } = require('../../middleware/auth.middleware');
const { authorize } = require('../../middleware/rbac.middleware');
const { validate } = require('../../middleware/validate.middleware');
const { MODULES, PERMISSIONS } = require('../../config/constants');
const {
  createUserSchema,
  updateUserSchema,
  createRoleSchema,
  updateRoleSchema,
  updateSystemConfigSchema,
  testEmailSchema,
} = require('../../validators/admin.validator');

const router = express.Router();

router.use(authenticate);

// User Management
router.get('/users', authorize(MODULES.ADMIN, PERMISSIONS.VIEW), adminController.listUsers);
router.post(
  '/users',
  authorize(MODULES.ADMIN, PERMISSIONS.ADD),
  validate(createUserSchema),
  adminController.createUser
);
router.patch(
  '/users/:id',
  authorize(MODULES.ADMIN, PERMISSIONS.EDIT),
  validate(updateUserSchema),
  adminController.updateUser
);

// Role & Permission Management
router.get('/roles', authorize(MODULES.ADMIN, PERMISSIONS.VIEW), adminController.listRoles);
router.post(
  '/roles',
  authorize(MODULES.ADMIN, PERMISSIONS.MANAGE),
  validate(createRoleSchema),
  adminController.createRole
);
router.patch(
  '/roles/:id',
  authorize(MODULES.ADMIN, PERMISSIONS.MANAGE),
  validate(updateRoleSchema),
  adminController.updateRole
);

// System Configuration (lead categories, stages, order statuses, thresholds)
router.get('/config', adminController.getSystemConfig);
router.patch(
  '/config',
  authorize(MODULES.ADMIN, PERMISSIONS.MANAGE),
  validate(updateSystemConfigSchema),
  adminController.updateSystemConfig
);
router.post(
  '/config/test-email',
  authorize(MODULES.ADMIN, PERMISSIONS.MANAGE),
  validate(testEmailSchema),
  adminController.sendTestEmail
);
router.post(
  '/config/indiamart-sync',
  authorize(MODULES.ADMIN, PERMISSIONS.MANAGE),
  adminController.syncIndiaMart
);
router.post(
  '/daily-report/send-now',
  authorize(MODULES.ADMIN, PERMISSIONS.MANAGE),
  adminController.sendDailyReportNow
);

// Audit Trail
router.get('/audit-logs', authorize(MODULES.ADMIN, PERMISSIONS.MANAGE), adminController.listAuditLogs);

module.exports = router;
