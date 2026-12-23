const express = require('express');
const vendorController = require('../../controllers/vendor.controller');
const { authenticate } = require('../../middleware/auth.middleware');
const { authorize } = require('../../middleware/rbac.middleware');
const { validate } = require('../../middleware/validate.middleware');
const { MODULES, PERMISSIONS } = require('../../config/constants');
const { createVendorSchema, updateVendorSchema } = require('../../validators/vendor.validator');

const router = express.Router();

router.use(authenticate);

router.get('/', authorize(MODULES.VENDORS, PERMISSIONS.VIEW), vendorController.listVendors);
router.post(
  '/',
  authorize(MODULES.VENDORS, PERMISSIONS.ADD),
  validate(createVendorSchema),
  vendorController.createVendor
);
router.get(
  '/purchase-board',
  authorize(MODULES.VENDORS, PERMISSIONS.VIEW),
  vendorController.getPurchaseBoard
);
router.get('/:id', authorize(MODULES.VENDORS, PERMISSIONS.VIEW), vendorController.getVendorById);
router.patch(
  '/:id',
  authorize(MODULES.VENDORS, PERMISSIONS.EDIT),
  validate(updateVendorSchema),
  vendorController.updateVendor
);

module.exports = router;
