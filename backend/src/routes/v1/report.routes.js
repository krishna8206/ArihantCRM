const express = require('express');
const reportController = require('../../controllers/report.controller');
const { authenticate } = require('../../middleware/auth.middleware');
const { authorize } = require('../../middleware/rbac.middleware');
const { validate } = require('../../middleware/validate.middleware');
const { MODULES, PERMISSIONS } = require('../../config/constants');
const { reportFilterSchema } = require('../../validators/report.validator');

const router = express.Router();

router.use(authenticate);

router.get(
  '/leads',
  authorize(MODULES.REPORTS, PERMISSIONS.VIEW),
  validate(reportFilterSchema, 'query'),
  reportController.getLeadReport
);
router.get(
  '/orders',
  authorize(MODULES.REPORTS, PERMISSIONS.VIEW),
  validate(reportFilterSchema, 'query'),
  reportController.getOrderReport
);
router.get(
  '/ledger',
  authorize(MODULES.REPORTS, PERMISSIONS.VIEW),
  validate(reportFilterSchema, 'query'),
  reportController.getLedgerReport
);
router.get(
  '/daily-snapshot',
  authorize(MODULES.REPORTS, PERMISSIONS.VIEW),
  validate(reportFilterSchema, 'query'),
  reportController.getDailySnapshotReport
);

module.exports = router;
