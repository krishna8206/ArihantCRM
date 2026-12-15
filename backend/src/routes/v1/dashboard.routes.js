const express = require('express');
const dashboardController = require('../../controllers/dashboard.controller');
const { authenticate } = require('../../middleware/auth.middleware');
const { authorize } = require('../../middleware/rbac.middleware');
const { MODULES, PERMISSIONS } = require('../../config/constants');

const router = express.Router();

router.use(authenticate);

router.get('/', authorize(MODULES.DASHBOARD, PERMISSIONS.VIEW), dashboardController.getDashboard);
router.get(
  '/recent-activity',
  authorize(MODULES.DASHBOARD, PERMISSIONS.VIEW),
  dashboardController.getRecentActivity
);

module.exports = router;
