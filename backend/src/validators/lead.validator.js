const Joi = require('joi');

const leadItemSchema = Joi.object({
  itemName: Joi.string().trim().max(200).allow('').default(''),
  quantityOrSize: Joi.string().trim().max(120).allow('').default(''),
  rate: Joi.number().min(0).default(0),
});

const createLeadSchema = Joi.object({
  leadName: Joi.string().trim().max(150).allow('').optional(),
  companyName: Joi.string().trim().max(150).allow('').optional(),
  contactPerson: Joi.string().trim().max(120).allow(''),
  mobileNumber: Joi.string().trim().max(20).allow('').optional(),
  email: Joi.string().email().allow(''),
  businessAddress: Joi.string().trim().max(400).allow(''),
  leadSource: Joi.string().trim().max(100).allow(''),
  productName: Joi.string().trim().max(200).allow(''),
  quantity: Joi.string().trim().max(80).allow(''),
  items: Joi.array().items(leadItemSchema).optional(),
  isProspect: Joi.boolean().optional(),
  requirementDetails: Joi.string().trim().max(2000).allow(''),
  enquiryDescription: Joi.string().trim().max(2000).allow(''),
  leadCreationDate: Joi.date().optional(),
  category: Joi.string().trim().optional(),
  currentStage: Joi.string().trim().optional(),
  followUpDate: Joi.date().allow(null).optional(),
  internalRemarks: Joi.string().trim().max(2000).allow(''),
  assignedTo: Joi.string().hex().length(24).allow(null).optional(),
}).custom((value, helpers) => {
  const hasLead = Boolean(value.leadName && value.leadName.trim());
  const hasCompany = Boolean(value.companyName && value.companyName.trim());
  if (!hasLead && !hasCompany) {
    return helpers.message('Either Lead Name or Company Name is required.');
  }
  return value;
});

const updateLeadSchema = Joi.object({
  leadName: Joi.string().trim().max(150).allow(''),
  companyName: Joi.string().trim().max(150).allow(''),
  contactPerson: Joi.string().trim().max(120).allow(''),
  mobileNumber: Joi.string().trim().max(20).allow(''),
  email: Joi.string().email().allow(''),
  businessAddress: Joi.string().trim().max(400).allow(''),
  leadSource: Joi.string().trim().max(100).allow(''),
  productName: Joi.string().trim().max(200).allow(''),
  quantity: Joi.string().trim().max(80).allow(''),
  items: Joi.array().items(leadItemSchema),
  isProspect: Joi.boolean().optional(),
  requirementDetails: Joi.string().trim().max(2000).allow(''),
  enquiryDescription: Joi.string().trim().max(2000).allow(''),
  category: Joi.string().trim(),
  followUpDate: Joi.date().allow(null),
  internalRemarks: Joi.string().trim().max(2000).allow(''),
  assignedTo: Joi.string().hex().length(24).allow(null),
}).min(1);

const transitionStageSchema = Joi.object({
  stage: Joi.string().trim().required(),
  remarks: Joi.string().trim().max(1000).allow(''),
});

const bulkCategorySchema = Joi.object({
  leadIds: Joi.array().items(Joi.string().hex().length(24)).min(1).required(),
  category: Joi.string().trim().required(),
});

module.exports = {
  createLeadSchema,
  updateLeadSchema,
  transitionStageSchema,
  bulkCategorySchema,
};
