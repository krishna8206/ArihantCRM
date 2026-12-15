const Joi = require('joi');
const { LEDGER_ACCOUNT_TYPES, PAYMENT_MODES } = require('../config/constants');

const createLedgerAccountSchema = Joi.object({
  accountType: Joi.string()
    .valid(...LEDGER_ACCOUNT_TYPES)
    .required(),
  accountName: Joi.string().trim().min(2).max(150).required(),
  companyName: Joi.string().trim().max(150).allow(''),
  mobileNumber: Joi.string().trim().max(20).allow(''),
  email: Joi.string().email().allow(''),
  address: Joi.string().trim().max(400).allow(''),
  linkedVendor: Joi.string().hex().length(24).allow(null).optional(),
  openingBalance: Joi.number().default(0),
  remarks: Joi.string().trim().max(1000).allow(''),
});

const updateLedgerAccountSchema = Joi.object({
  accountName: Joi.string().trim().min(2).max(150),
  companyName: Joi.string().trim().max(150).allow(''),
  mobileNumber: Joi.string().trim().max(20).allow(''),
  email: Joi.string().email().allow(''),
  address: Joi.string().trim().max(400).allow(''),
  remarks: Joi.string().trim().max(1000).allow(''),
  isActive: Joi.boolean(),
}).min(1);

const createTransactionSchema = Joi.object({
  ledgerAccountId: Joi.string().hex().length(24).required(),
  transactionDate: Joi.date().optional(),
  transactionReference: Joi.string().trim().max(100).allow(''),
  description: Joi.string().trim().min(2).max(500).required(),
  debitAmount: Joi.number().min(0).default(0),
  creditAmount: Joi.number().min(0).default(0),
  paymentMode: Joi.string()
    .valid(...PAYMENT_MODES)
    .default('Bank Transfer'),
  remarks: Joi.string().trim().max(1000).allow(''),
  linkedOrder: Joi.string().hex().length(24).allow(null).optional(),
}).custom((value, helpers) => {
  if (value.debitAmount === 0 && value.creditAmount === 0) {
    return helpers.message('Either debitAmount or creditAmount must be greater than 0.');
  }
  if (value.debitAmount > 0 && value.creditAmount > 0) {
    return helpers.message('A single transaction cannot have both debitAmount and creditAmount > 0.');
  }
  return value;
});

module.exports = {
  createLedgerAccountSchema,
  updateLedgerAccountSchema,
  createTransactionSchema,
};
