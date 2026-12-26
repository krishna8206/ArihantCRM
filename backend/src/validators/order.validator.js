const Joi = require('joi');

const orderItemSchema = Joi.object({
  serialNumber: Joi.number().integer().min(1).optional(),
  itemName: Joi.string().trim().max(250).allow('').default(''),
  quantity: Joi.number().min(0).default(0),
  uom: Joi.string().trim().max(40).allow('').default('Nos'),
  rate: Joi.number().min(0).default(0),
  stage: Joi.string().trim().max(60).allow('').default('Pending'),
});

const createOrderSchema = Joi.object({
  orderNumber: Joi.string().trim().max(60).optional(),
  customerName: Joi.string().trim().max(150).allow('').optional(),
  companyDetails: Joi.string().trim().max(250).allow('').optional(),
  contactInformation: Joi.object({
    mobileNumber: Joi.string().trim().max(20).allow('').optional(),
    email: Joi.string().email().allow(''),
    address: Joi.string().trim().max(400).allow(''),
  }).optional(),
  orderDate: Joi.date().optional(),
  productOrServiceDetails: Joi.string().trim().max(500).allow('').optional(),
  quantity: Joi.number().min(0).optional(),
  items: Joi.array().items(orderItemSchema).optional(),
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
}).custom((value, helpers) => {
  const hasCustomer = Boolean(value.customerName && value.customerName.trim());
  const hasCompany = Boolean(value.companyDetails && value.companyDetails.trim());
  if (!hasCustomer && !hasCompany) {
    return helpers.message('Either Company Name or Contact / Person Name is required.');
  }
  return value;
});

const updateOrderSchema = Joi.object({
  customerName: Joi.string().trim().max(150).allow(''),
  companyDetails: Joi.string().trim().max(250).allow(''),
  contactInformation: Joi.object({
    mobileNumber: Joi.string().trim().max(20).allow(''),
    email: Joi.string().email().allow(''),
    address: Joi.string().trim().max(400).allow(''),
  }),
  productOrServiceDetails: Joi.string().trim().max(500).allow(''),
  quantity: Joi.number().min(0),
  items: Joi.array().items(orderItemSchema),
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
