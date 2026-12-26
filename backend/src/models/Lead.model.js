const mongoose = require('mongoose');
const { DEFAULT_LEAD_CATEGORIES, DEFAULT_LEAD_STAGES } = require('../config/constants');

const leadSchema = new mongoose.Schema(
  {
    leadName: {
      type: String,
      trim: true,
      default: '',
      index: true,
    },
    companyName: {
      type: String,
      trim: true,
      default: '',
      index: true,
    },
    contactPerson: {
      type: String,
      trim: true,
      default: '',
    },
    mobileNumber: {
      type: String,
      trim: true,
      default: '',
      index: true,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
      index: true,
    },
    businessAddress: {
      type: String,
      trim: true,
      default: '',
    },
    leadSource: {
      type: String,
      trim: true,
      default: 'Direct',
    },
    productName: {
      type: String,
      trim: true,
      default: '',
    },
    quantity: {
      type: String,
      trim: true,
      default: '',
    },
    items: [
      {
        itemName: { type: String, trim: true, default: '' },
        quantityOrSize: { type: String, trim: true, default: '' },
        rate: { type: Number, default: 0, min: 0 },
      },
    ],
    isProspect: {
      type: Boolean,
      default: false,
      index: true,
    },
    externalInquiryId: {
      type: String,
      trim: true,
      sparse: true,
      unique: true,
    },
    requirementDetails: {
      type: String,
      trim: true,
      default: '',
    },
    enquiryDescription: {
      type: String,
      trim: true,
      default: '',
    },
    leadCreationDate: {
      type: Date,
      default: Date.now,
      index: true,
    },
    category: {
      type: String,
      default: DEFAULT_LEAD_CATEGORIES[0],
      index: true,
    },
    currentStage: {
      type: String,
      default: DEFAULT_LEAD_STAGES[0],
      index: true,
    },
    stageEnteredAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    followUpDate: {
      type: Date,
      default: null,
      index: true,
    },
    internalRemarks: {
      type: String,
      trim: true,
      default: '',
    },
    // Time-tracking & performance metrics (Section 4.6)
    firstResponseAt: {
      type: Date,
      default: null,
    },
    responseTimeMinutes: {
      type: Number,
      default: null,
    },
    quotationPreparedAt: {
      type: Date,
      default: null,
    },
    quotationSentAt: {
      type: Date,
      default: null,
    },
    quotationTurnaroundMinutes: {
      type: Number,
      default: null,
    },
    convertedAt: {
      type: Date,
      default: null,
    },
    conversionTimeMinutes: {
      type: Number,
      default: null,
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    isDeleted: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Lead', leadSchema);
