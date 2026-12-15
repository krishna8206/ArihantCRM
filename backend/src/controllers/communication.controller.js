const communicationService = require('../services/communication.service');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const env = require('../config/env');
const { MODULES } = require('../config/constants');
const { logActivity } = require('../utils/auditLogger');

const sendCommunication = asyncHandler(async (req, res) => {
  const log = await communicationService.sendCommunication(req.body, req.user._id);
  await logActivity({
    actor: req.user._id,
    module: MODULES.COMMUNICATIONS,
    action: `${String(req.body.channel || 'MESSAGE').toUpperCase()}_SENT`,
    entityId: log._id,
    details: { entityType: req.body.entityType, recipient: req.body.recipient, status: log.status },
    ipAddress: req.ip,
  });
  return ApiResponse.send(res, 201, log, 'Communication processed');
});

const sendBulkCommunication = asyncHandler(async (req, res) => {
  const result = await communicationService.sendBulkCommunication(req.body, req.user._id);
  await logActivity({
    actor: req.user._id,
    module: MODULES.COMMUNICATIONS,
    action: `BULK_${String(req.body.channel || 'MESSAGE').toUpperCase()}_SENT`,
    details: { entityType: req.body.entityType, count: req.body.entityIds?.length || 0 },
    ipAddress: req.ip,
  });
  return ApiResponse.send(res, 200, result, 'Bulk communication processed');
});

const listHistory = asyncHandler(async (req, res) => {
  const { logs, meta } = await communicationService.listCommunicationHistory(req.query);
  return ApiResponse.send(res, 200, logs, 'Communication history retrieved', meta);
});

const inboundEmailWebhook = asyncHandler(async (req, res) => {
  const log = await communicationService.recordInboundEmail(req.body);
  return ApiResponse.send(res, 201, log, 'Inbound email associated');
});

const verifyWhatsAppWebhook = (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode === 'subscribe' && token === env.whatsapp.webhookVerifyToken) {
    return res.status(200).send(challenge);
  }
  return res.sendStatus(403);
};

module.exports = {
  sendCommunication,
  sendBulkCommunication,
  listHistory,
  inboundEmailWebhook,
  verifyWhatsAppWebhook,
};
