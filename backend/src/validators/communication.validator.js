const Joi = require('joi');
const { COMMUNICATION_CHANNELS } = require('../config/constants');

const sendCommunicationSchema = Joi.object({
  channel: Joi.string()
    .valid(...COMMUNICATION_CHANNELS)
    .required(),
  entityType: Joi.string().valid('Lead', 'Order', 'Vendor', 'LedgerAccount').required(),
  entityId: Joi.string().hex().length(24).required(),
  recipientAddress: Joi.string().trim().min(3).max(200).optional(),
  subject: Joi.string().trim().max(300).allow(''),
  messageBody: Joi.string().trim().min(1).max(5000).required(),
});

const bulkCommunicationSchema = Joi.object({
  channel: Joi.string()
    .valid(...COMMUNICATION_CHANNELS)
    .required(),
  entityType: Joi.string().valid('Lead', 'Order', 'Vendor', 'LedgerAccount').required(),
  entityIds: Joi.array().items(Joi.string().hex().length(24)).min(1).max(200).required(),
  subject: Joi.string().trim().max(300).allow(''),
  messageBody: Joi.string().trim().min(1).max(5000).required(),
});

const inboundEmailSchema = Joi.object({
  fromEmail: Joi.string().email().required(),
  subject: Joi.string().trim().max(300).allow(''),
  messageBody: Joi.string().trim().min(1).required(),
  providerMessageId: Joi.string().trim().allow(''),
});

module.exports = {
  sendCommunicationSchema,
  bulkCommunicationSchema,
  inboundEmailSchema,
};
