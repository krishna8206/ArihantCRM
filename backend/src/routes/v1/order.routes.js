const express = require('express');
const orderController = require('../../controllers/order.controller');
const { authenticate } = require('../../middleware/auth.middleware');
const { authorize } = require('../../middleware/rbac.middleware');
const { validate } = require('../../middleware/validate.middleware');
const { uploadExcel } = require('../../middleware/upload.middleware');
const { MODULES, PERMISSIONS } = require('../../config/constants');
const {
  createOrderSchema,
  updateOrderSchema,
  updateOrderStatusSchema,
} = require('../../validators/order.validator');

const router = express.Router();

router.use(authenticate);

router.get(
  '/monitoring',
  authorize(MODULES.ORDERS, PERMISSIONS.VIEW),
  orderController.getOrderMonitoringSummary
);
router.get('/export/excel', authorize(MODULES.ORDERS, PERMISSIONS.EXPORT), orderController.exportOrdersExcel);
router.post(
  '/bulk/import',
  authorize(MODULES.ORDERS, PERMISSIONS.ADD),
  uploadExcel.single('file'),
  orderController.bulkImportOrders
);

router.get('/', authorize(MODULES.ORDERS, PERMISSIONS.VIEW), orderController.listOrders);
router.post(
  '/',
  authorize(MODULES.ORDERS, PERMISSIONS.ADD),
  validate(createOrderSchema),
  orderController.createOrder
);
router.get('/:id', authorize(MODULES.ORDERS, PERMISSIONS.VIEW), orderController.getOrderById);
router.patch(
  '/:id',
  authorize(MODULES.ORDERS, PERMISSIONS.EDIT),
  validate(updateOrderSchema),
  orderController.updateOrder
);
router.patch(
  '/:id/status',
  authorize(MODULES.ORDERS, PERMISSIONS.EDIT),
  validate(updateOrderStatusSchema),
  orderController.updateOrderStatus
);
router.delete('/:id', authorize(MODULES.ORDERS, PERMISSIONS.DELETE), orderController.deleteOrder);

module.exports = router;
