const Joi = require('joi');

const createVendorSchema = Joi.object({
  vendorName: Joi.string().trim().min(2).max(150).required(),
  companyName: Joi.string().trim().max(150).allow(''),
  contactPerson: Joi.string().trim().max(120).allow(''),
  mobileNumber: Joi.string().trim().min(7).max(20).required(),
  email: Joi.string().email().allow(''),
  address: Joi.string().trim().max(400).allow(''),
  activityCategory: Joi.string().trim().max(100).allow(''),
  remarks: Joi.string().trim().max(1000).allow(''),
  isActive: Joi.boolean().default(true),
});

const updateVendorSchema = Joi.object({
  vendorName: Joi.string().trim().min(2).max(150),
  companyName: Joi.string().trim().max(150).allow(''),
  contactPerson: Joi.string().trim().max(120).allow(''),
  mobileNumber: Joi.string().trim().min(7).max(20),
  email: Joi.string().email().allow(''),
  address: Joi.string().trim().max(400).allow(''),
  activityCategory: Joi.string().trim().max(100).allow(''),
  remarks: Joi.string().trim().max(1000).allow(''),
  isActive: Joi.boolean(),
}).min(1);

module.exports = { createVendorSchema, updateVendorSchema };
