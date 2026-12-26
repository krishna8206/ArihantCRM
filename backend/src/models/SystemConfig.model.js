const mongoose = require('mongoose');
const {
  DEFAULT_LEAD_CATEGORIES,
  DEFAULT_LEAD_STAGES,
  DEFAULT_ORDER_STATUSES,
  DEFAULT_LEAD_SOURCES,
  DEFAULT_VENDOR_CATEGORIES,
} = require('../config/constants');

const systemConfigSchema = new mongoose.Schema(
  {
    singletonKey: {
      type: String,
      default: 'GLOBAL',
      unique: true,
    },
    companyName: {
      type: String,
      default: 'Arihant Engineering Works',
    },
    companyPhone: {
      type: String,
      default: '',
    },
    companyEmail: {
      type: String,
      default: '',
    },
    companyWebsite: {
      type: String,
      default: '',
    },
    companyAddress: {
      type: String,
      default: '',
    },
    gstNumber: {
      type: String,
      default: '',
    },
    leadCategories: {
      type: [String],
      default: DEFAULT_LEAD_CATEGORIES,
    },
    leadStages: {
      type: [String],
      default: DEFAULT_LEAD_STAGES,
    },
    orderStatuses: {
      type: [String],
      default: DEFAULT_ORDER_STATUSES,
    },
    leadSources: {
      type: [String],
      default: DEFAULT_LEAD_SOURCES,
    },
    vendorCategories: {
      type: [String],
      default: DEFAULT_VENDOR_CATEGORIES,
    },
    stalledLeadThresholdHours: {
      type: Number,
      default: 72,
    },
    ledgerOverdueReminderDays: {
      type: Number,
      default: 30,
    },
    emailSettings: {
      smtpHost: { type: String, default: '' },
      smtpPort: { type: Number, default: 587 },
      smtpSecure: { type: Boolean, default: false },
      smtpUser: { type: String, default: '' },
      smtpPass: { type: String, default: '' },
      fromName: { type: String, default: '' },
      fromAddress: { type: String, default: '' },
    },
    indiamartSettings: {
      enabled: { type: Boolean, default: false },
      endpointUrl: {
        type: String,
        default: 'https://mapi.indiamart.com/wservce/crm/crmListing/v2/',
      },
      apiKey: { type: String, default: '' },
      lastSyncedAt: { type: Date, default: null },
      lastSyncCount: { type: Number, default: 0 },
    },
    dailyReportSettings: {
      enabled: { type: Boolean, default: false },
      recipients: { type: [String], default: [] },
      lastSentAt: { type: Date, default: null },
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('SystemConfig', systemConfigSchema);
