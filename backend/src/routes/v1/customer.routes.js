const express = require('express');
const customerController = require('../../controllers/customer.controller');
const { authenticate } = require('../../middleware/auth.middleware');
const { authorize } = require('../../middleware/rbac.middleware');
const { validate } = require('../../middleware/validate.middleware');
const { MODULES, PERMISSIONS } = require('../../config/constants');
const { createCustomerSchema, updateCustomerSchema } = require('../../validators/customer.validator');

const router = express.Router();

router.use(authenticate);

router.get('/', authorize(MODULES.CUSTOMERS, PERMISSIONS.VIEW), customerController.listCustomers);
router.post(
  '/',
  authorize(MODULES.CUSTOMERS, PERMISSIONS.ADD),
  validate(createCustomerSchema),
  customerController.createCustomer
);
router.get('/:id', authorize(MODULES.CUSTOMERS, PERMISSIONS.VIEW), customerController.getCustomerById);
router.patch(
  '/:id',
  authorize(MODULES.CUSTOMERS, PERMISSIONS.EDIT),
  validate(updateCustomerSchema),
  customerController.updateCustomer
);

module.exports = router;
