const mongoose = require('mongoose');
const { COMMUNICATION_CHANNELS, COMMUNICATION_DIRECTIONS } = require('../config/constants');

const communicationLogSchema = new mongoose.Schema(
  {
    channel: {
      type: String,
      enum: COMMUNICATION_CHANNELS,
      required: true,
      index: true,
    },
    direction: {
      type: String,
      enum: COMMUNICATION_DIRECTIONS,
      default: 'Outbound',
    },
    entityType: {
      type: String,
      enum: ['Lead', 'Order', 'Vendor', 'LedgerAccount'],
      required: true,
      index: true,
    },
    entityId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    recipientAddress: {
      type: String,
      required: true,
      trim: true,
    },
    subject: {
      type: String,
      trim: true,
      default: '',
    },
    messageBody: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ['Queued', 'Sent', 'Delivered', 'Failed', 'Received'],
      default: 'Sent',
      index: true,
    },
    providerMessageId: {
      type: String,
      default: '',
    },
    errorReason: {
      type: String,
      default: '',
    },
    sentBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('CommunicationLog', communicationLogSchema);
