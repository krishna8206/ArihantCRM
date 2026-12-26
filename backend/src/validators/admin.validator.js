const Joi = require('joi');
const { MODULES, ALL_PERMISSIONS } = require('../config/constants');

const permissionMapSchema = Joi.object(
  Object.values(MODULES).reduce((acc, mod) => {
    acc[mod] = Joi.array().items(Joi.string().valid(...ALL_PERMISSIONS));
    return acc;
  }, {})
);

const createUserSchema = Joi.object({
  name: Joi.string().trim().min(2).max(120).required(),
  email: Joi.string().email().required(),
  mobile: Joi.string().trim().max(20).allow(''),
  password: Joi.string().min(6).max(128).required(),
  roleId: Joi.string().hex().length(24).required(),
  isActive: Joi.boolean().default(true),
  customPermissions: permissionMapSchema.optional(),
});

const updateUserSchema = Joi.object({
  name: Joi.string().trim().min(2).max(120),
  mobile: Joi.string().trim().max(20).allow(''),
  roleId: Joi.string().hex().length(24),
  isActive: Joi.boolean(),
  password: Joi.string().min(6).max(128),
  customPermissions: permissionMapSchema.allow(null),
}).min(1);

const createRoleSchema = Joi.object({
  name: Joi.string().trim().min(2).max(80).required(),
  description: Joi.string().trim().max(300).allow(''),
  permissions: permissionMapSchema.required(),
});

const updateRoleSchema = Joi.object({
  name: Joi.string().trim().min(2).max(80),
  description: Joi.string().trim().max(300).allow(''),
  isActive: Joi.boolean(),
  permissions: permissionMapSchema,
}).min(1);

const updateSystemConfigSchema = Joi.object({
  companyName: Joi.string().trim().min(2).max(150),
  companyPhone: Joi.string().trim().max(30).allow(''),
  companyEmail: Joi.string().trim().max(150).allow(''),
  companyWebsite: Joi.string().trim().max(200).allow(''),
  companyAddress: Joi.string().trim().max(400).allow(''),
  gstNumber: Joi.string().trim().max(30).allow(''),
  leadCategories: Joi.array().items(Joi.string().trim().min(1)).min(1),
  leadStages: Joi.array().items(Joi.string().trim().min(1)).min(1),
  orderStatuses: Joi.array().items(Joi.string().trim().min(1)).min(1),
  leadSources: Joi.array().items(Joi.string().trim().min(1)).min(1),
  vendorCategories: Joi.array().items(Joi.string().trim().min(1)).min(1),
  stalledLeadThresholdHours: Joi.number().integer().min(1).max(720),
  ledgerOverdueReminderDays: Joi.number().integer().min(1).max(365),
  emailSettings: Joi.object({
    smtpHost: Joi.string().trim().max(150).allow(''),
    smtpPort: Joi.number().integer().min(1).max(65535),
    smtpSecure: Joi.boolean(),
    smtpUser: Joi.string().trim().max(150).allow(''),
    smtpPass: Joi.string().max(200).allow(''),
    fromName: Joi.string().trim().max(150).allow(''),
    fromAddress: Joi.string().trim().max(150).allow(''),
  }),
  indiamartSettings: Joi.object({
    enabled: Joi.boolean(),
    endpointUrl: Joi.string().trim().max(300).allow(''),
    apiKey: Joi.string().max(300).allow(''),
  }),
  dailyReportSettings: Joi.object({
    enabled: Joi.boolean(),
    recipients: Joi.array().items(Joi.string().trim().email()).default([]),
  }),
}).min(1);

const testEmailSchema = Joi.object({
  to: Joi.string().email().required(),
});

module.exports = {
  createUserSchema,
  updateUserSchema,
  createRoleSchema,
  updateRoleSchema,
  updateSystemConfigSchema,
  testEmailSchema,
};
