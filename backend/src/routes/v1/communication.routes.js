const express = require('express');
const communicationController = require('../../controllers/communication.controller');
const { authenticate } = require('../../middleware/auth.middleware');
const { authorize } = require('../../middleware/rbac.middleware');
const { validate } = require('../../middleware/validate.middleware');
const { MODULES, PERMISSIONS } = require('../../config/constants');
const {
  sendCommunicationSchema,
  bulkCommunicationSchema,
  inboundEmailSchema,
} = require('../../validators/communication.validator');

const router = express.Router();

// Public provider webhooks
router.get('/webhooks/whatsapp', communicationController.verifyWhatsAppWebhook);
router.post(
  '/webhooks/email-inbound',
  validate(inboundEmailSchema),
  communicationController.inboundEmailWebhook
);

router.use(authenticate);

router.get(
  '/history',
  authorize(MODULES.COMMUNICATIONS, PERMISSIONS.VIEW),
  communicationController.listHistory
);
router.post(
  '/send',
  authorize(MODULES.COMMUNICATIONS, PERMISSIONS.ADD),
  validate(sendCommunicationSchema),
  communicationController.sendCommunication
);
router.post(
  '/send-bulk',
  authorize(MODULES.COMMUNICATIONS, PERMISSIONS.ADD),
  validate(bulkCommunicationSchema),
  communicationController.sendBulkCommunication
);

module.exports = router;
