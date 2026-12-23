const Joi = require('joi');

const createOrderSchema = Joi.object({
  orderNumber: Joi.string().trim().max(60).optional(),
  customerName: Joi.string().trim().min(2).max(150).required(),
  companyDetails: Joi.string().trim().max(250).allow(''),
  contactInformation: Joi.object({
    mobileNumber: Joi.string().trim().min(7).max(20).required(),
    email: Joi.string().email().allow(''),
    address: Joi.string().trim().max(400).allow(''),
  }).required(),
  orderDate: Joi.date().optional(),
  productOrServiceDetails: Joi.string().trim().min(2).max(500).required(),
  quantity: Joi.number().min(0).required(),
  purchaseQuantity: Joi.number().min(0).optional(),
  stockQuantity: Joi.number().min(0).optional(),
  pricingInformation: Joi.object({
    unitPrice: Joi.number().min(0).default(0),
    totalAmount: Joi.number().min(0).default(0),
    currency: Joi.string().trim().max(10).default('INR'),
  }).optional(),
  orderDescription: Joi.string().trim().max(2000).allow(''),
  assignedVendor: Joi.string().hex().length(24).allow(null).optional(),
  vendorOrderStatus: Joi.string().trim().max(100).allow(''),
  vendorActivityCategory: Joi.string().trim().max(100).allow(''),
  expectedDeliveryDate: Joi.date().allow(null).optional(),
  currentStatus: Joi.string().trim().optional(),
  internalRemarks: Joi.string().trim().max(2000).allow(''),
  linkedLead: Joi.string().hex().length(24).allow(null).optional(),
});

const updateOrderSchema = Joi.object({
  customerName: Joi.string().trim().min(2).max(150),
  companyDetails: Joi.string().trim().max(250).allow(''),
  contactInformation: Joi.object({
    mobileNumber: Joi.string().trim().min(7).max(20),
    email: Joi.string().email().allow(''),
    address: Joi.string().trim().max(400).allow(''),
  }),
  productOrServiceDetails: Joi.string().trim().min(2).max(500),
  quantity: Joi.number().min(0),
  purchaseQuantity: Joi.number().min(0),
  stockQuantity: Joi.number().min(0),
  pricingInformation: Joi.object({
    unitPrice: Joi.number().min(0),
    totalAmount: Joi.number().min(0),
    currency: Joi.string().trim().max(10),
  }),
  orderDescription: Joi.string().trim().max(2000).allow(''),
  assignedVendor: Joi.string().hex().length(24).allow(null),
  vendorOrderStatus: Joi.string().trim().max(100).allow(''),
  vendorActivityCategory: Joi.string().trim().max(100).allow(''),
  expectedDeliveryDate: Joi.date().allow(null),
  currentStatus: Joi.string().trim(),
  internalRemarks: Joi.string().trim().max(2000).allow(''),
}).min(1);

const updateOrderStatusSchema = Joi.object({
  status: Joi.string().trim().required(),
  internalRemarks: Joi.string().trim().max(1000).allow(''),
});

module.exports = {
  createOrderSchema,
  updateOrderSchema,
  updateOrderStatusSchema,
};
