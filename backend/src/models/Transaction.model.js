const mongoose = require('mongoose');
const { PAYMENT_MODES } = require('../config/constants');

const transactionSchema = new mongoose.Schema(
  {
    ledgerAccount: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'LedgerAccount',
      required: true,
      index: true,
    },
    transactionDate: {
      type: Date,
      default: Date.now,
      index: true,
    },
    transactionReference: {
      type: String,
      trim: true,
      default: '',
      index: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    debitAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    creditAmount: {
      type: Number,
      default: 0,
      min: 0,
    },
    paymentMode: {
      type: String,
      enum: PAYMENT_MODES,
      default: 'Bank Transfer',
    },
    remarks: {
      type: String,
      trim: true,
      default: '',
    },
    runningBalance: {
      type: Number,
      required: true,
    },
    linkedOrder: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Transaction', transactionSchema);
