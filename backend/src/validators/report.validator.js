const Joi = require('joi');

const reportFilterSchema = Joi.object({
  date: Joi.date().optional(),
  startDate: Joi.date().optional(),
  endDate: Joi.date().optional(),
  leadCategory: Joi.string().trim().optional(),
  leadStage: Joi.string().trim().optional(),
  orderStatus: Joi.string().trim().optional(),
  vendorId: Joi.string().hex().length(24).optional(),
  customerName: Joi.string().trim().optional(),
  accountId: Joi.string().hex().length(24).optional(),
  accountType: Joi.string().valid('Customer', 'Vendor').optional(),
  transactionType: Joi.string().valid('debit', 'credit').optional(),
  format: Joi.string().valid('json', 'excel', 'pdf').default('json'),
});

module.exports = { reportFilterSchema };
