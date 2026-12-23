const Joi = require('joi');

const createLeadSchema = Joi.object({
  leadName: Joi.string().trim().min(2).max(150).required(),
  companyName: Joi.string().trim().max(150).allow(''),
  contactPerson: Joi.string().trim().max(120).allow(''),
  mobileNumber: Joi.string().trim().min(7).max(20).required(),
  email: Joi.string().email().allow(''),
  businessAddress: Joi.string().trim().max(400).allow(''),
  leadSource: Joi.string().trim().max(100).allow(''),
  productName: Joi.string().trim().max(200).allow(''),
  quantity: Joi.string().trim().max(80).allow(''),
  isProspect: Joi.boolean().optional(),
  requirementDetails: Joi.string().trim().max(2000).allow(''),
  enquiryDescription: Joi.string().trim().max(2000).allow(''),
  leadCreationDate: Joi.date().optional(),
  category: Joi.string().trim().optional(),
  currentStage: Joi.string().trim().optional(),
  followUpDate: Joi.date().allow(null).optional(),
  internalRemarks: Joi.string().trim().max(2000).allow(''),
  assignedTo: Joi.string().hex().length(24).allow(null).optional(),
});

const updateLeadSchema = Joi.object({
  leadName: Joi.string().trim().min(2).max(150),
  companyName: Joi.string().trim().max(150).allow(''),
  contactPerson: Joi.string().trim().max(120).allow(''),
  mobileNumber: Joi.string().trim().min(7).max(20),
  email: Joi.string().email().allow(''),
  businessAddress: Joi.string().trim().max(400).allow(''),
  leadSource: Joi.string().trim().max(100).allow(''),
  productName: Joi.string().trim().max(200).allow(''),
  quantity: Joi.string().trim().max(80).allow(''),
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
