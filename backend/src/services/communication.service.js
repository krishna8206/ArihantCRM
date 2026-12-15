const CommunicationLog = require('../models/CommunicationLog.model');
const Lead = require('../models/Lead.model');
const LeadActivityLog = require('../models/LeadActivityLog.model');
const Order = require('../models/Order.model');
const Vendor = require('../models/Vendor.model');
const LedgerAccount = require('../models/LedgerAccount.model');
const ApiError = require('../utils/ApiError');
const { diffInMinutes } = require('../utils/timeCalculations');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const { sendWhatsAppMessage } = require('./integrations/whatsapp.provider');
const { sendEmailMessage } = require('./integrations/email.provider');

async function resolveEntityContact(entityType, entityId, channel) {
  let doc = null;
  let phone = '';
  let email = '';

  if (entityType === 'Lead') {
    doc = await Lead.findOne({ _id: entityId, isDeleted: false });
    if (doc) {
      phone = doc.mobileNumber;
      email = doc.email;
    }
  } else if (entityType === 'Order') {
    doc = await Order.findOne({ _id: entityId, isDeleted: false });
    if (doc && doc.contactInformation) {
      phone = doc.contactInformation.mobileNumber;
      email = doc.contactInformation.email;
    }
  } else if (entityType === 'Vendor') {
    doc = await Vendor.findById(entityId);
    if (doc) {
      phone = doc.mobileNumber;
      email = doc.email;
    }
  } else if (entityType === 'LedgerAccount') {
    doc = await LedgerAccount.findById(entityId);
    if (doc) {
      phone = doc.mobileNumber;
      email = doc.email;
    }
  }

  if (!doc) {
    throw new ApiError(404, `${entityType} record not found.`);
  }

  return {
    doc,
    address: channel === 'WhatsApp' ? phone : email,
  };
}

async function sendCommunication(payload, actorId) {
  const { doc, address } = await resolveEntityContact(
    payload.entityType,
    payload.entityId,
    payload.channel
  );
  const recipientAddress = payload.recipientAddress || address;

  if (!recipientAddress) {
    throw new ApiError(
      400,
      `No ${payload.channel === 'WhatsApp' ? 'mobile number' : 'email address'} found for this ${payload.entityType}.`
    );
  }

  let dispatchResult = { status: 'Failed', providerMessageId: '', errorReason: '' };
  try {
    if (payload.channel === 'WhatsApp') {
      dispatchResult = await sendWhatsAppMessage({
        to: recipientAddress,
        messageBody: payload.messageBody,
      });
    } else {
      dispatchResult = await sendEmailMessage({
        to: recipientAddress,
        subject: payload.subject,
        messageBody: payload.messageBody,
      });
    }
  } catch (err) {
    dispatchResult = {
      status: 'Failed',
      providerMessageId: '',
      errorReason: err.message,
    };
  }

  const log = await CommunicationLog.create({
    channel: payload.channel,
    direction: 'Outbound',
    entityType: payload.entityType,
    entityId: payload.entityId,
    recipientAddress,
    subject: payload.subject || '',
    messageBody: payload.messageBody,
    status: dispatchResult.status,
    providerMessageId: dispatchResult.providerMessageId || '',
    errorReason: dispatchResult.errorReason || '',
    sentBy: actorId,
  });

  if (payload.entityType === 'Lead') {
    const now = new Date();
    if (!doc.firstResponseAt) {
      doc.firstResponseAt = now;
      doc.responseTimeMinutes = diffInMinutes(doc.leadCreationDate, now);
      await doc.save();
    }
    await LeadActivityLog.create({
      lead: doc._id,
      activityType: 'COMMUNICATION',
      remarks: `${payload.channel} sent to ${recipientAddress}`,
      performedBy: actorId,
    });
  }

  return log;
}

async function sendBulkCommunication(payload, actorId) {
  const results = [];
  const errors = [];

  for (const entityId of payload.entityIds) {
    try {
      const log = await sendCommunication(
        {
          channel: payload.channel,
          entityType: payload.entityType,
          entityId,
          subject: payload.subject,
          messageBody: payload.messageBody,
        },
        actorId
      );
      results.push(log._id);
    } catch (err) {
      errors.push({ entityId, error: err.message });
    }
  }

  return {
    totalRequested: payload.entityIds.length,
    processedCount: results.length,
    failedCount: errors.length,
    errors,
  };
}

async function listCommunicationHistory(query = {}) {
  const { page, limit, skip } = parsePagination(query);
  const filter = {};

  if (query.channel) filter.channel = query.channel;
  if (query.entityType) filter.entityType = query.entityType;
  if (query.entityId) filter.entityId = query.entityId;

  const [logs, total] = await Promise.all([
    CommunicationLog.find(filter)
      .populate('sentBy', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    CommunicationLog.countDocuments(filter),
  ]);

  return { logs, meta: buildPaginationMeta(total, page, limit) };
}

async function recordInboundEmail({ fromEmail, subject, messageBody, providerMessageId }) {
  const email = fromEmail.toLowerCase();
  const lead = await Lead.findOne({ email, isDeleted: false });
  const order = !lead ? await Order.findOne({ 'contactInformation.email': email, isDeleted: false }) : null;
  const account = !lead && !order ? await LedgerAccount.findOne({ email }) : null;

  let entityType = 'Lead';
  let entityId = null;

  if (lead) {
    entityType = 'Lead';
    entityId = lead._id;
  } else if (order) {
    entityType = 'Order';
    entityId = order._id;
  } else if (account) {
    entityType = 'LedgerAccount';
    entityId = account._id;
  } else {
    throw new ApiError(404, `No Lead, Order, or LedgerAccount matched incoming email '${fromEmail}'.`);
  }

  return CommunicationLog.create({
    channel: 'Email',
    direction: 'Inbound',
    entityType,
    entityId,
    recipientAddress: email,
    subject: subject || '',
    messageBody,
    status: 'Received',
    providerMessageId: providerMessageId || '',
  });
}

module.exports = {
  sendCommunication,
  sendBulkCommunication,
  listCommunicationHistory,
  recordInboundEmail,
};
