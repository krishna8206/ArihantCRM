const mongoose = require('mongoose');
const { DEFAULT_ORDER_STATUSES } = require('../config/constants');

const orderSchema = new mongoose.Schema(
  {
    orderNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    customerName: {
      type: String,
      trim: true,
      default: '',
      index: true,
    },
    companyDetails: {
      type: String,
      trim: true,
      default: '',
    },
    contactInformation: {
      mobileNumber: {
        type: String,
        trim: true,
        default: '',
      },
      email: {
        type: String,
        trim: true,
        lowercase: true,
        default: '',
      },
      address: {
        type: String,
        trim: true,
        default: '',
      },
    },
    orderDate: {
      type: Date,
      default: Date.now,
      index: true,
    },
    productOrServiceDetails: {
      type: String,
      trim: true,
      default: '',
    },
    quantity: {
      type: Number,
      default: 0,
      min: 0,
    },
    items: [
      {
        serialNumber: { type: Number, default: 1 },
        itemName: { type: String, trim: true, default: '' },
        quantity: { type: Number, default: 0, min: 0 },
        uom: { type: String, trim: true, default: 'Nos' },
        rate: { type: Number, default: 0, min: 0 },
        stage: { type: String, trim: true, default: 'Pending' },
      },
    ],
    purchaseQuantity: {
      type: Number,
      default: 0,
      min: 0,
    },
    stockQuantity: {
      type: Number,
      default: 0,
      min: 0,
    },
    pricingInformation: {
      unitPrice: {
        type: Number,
        default: 0,
        min: 0,
      },
      totalAmount: {
        type: Number,
        default: 0,
        min: 0,
      },
      currency: {
        type: String,
        default: 'INR',
      },
    },
    orderDescription: {
      type: String,
      trim: true,
      default: '',
    },
    assignedVendor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      default: null,
      index: true,
    },
    vendorOrderStatus: {
      type: String,
      trim: true,
      default: '',
    },
    vendorActivityCategory: {
      type: String,
      trim: true,
      default: '',
    },
    expectedDeliveryDate: {
      type: Date,
      default: null,
      index: true,
    },
    deliveredAt: {
      type: Date,
      default: null,
    },
    currentStatus: {
      type: String,
      default: DEFAULT_ORDER_STATUSES[0],
      index: true,
    },
    internalRemarks: {
      type: String,
      trim: true,
      default: '',
    },
    linkedLead: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Lead',
      default: null,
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

module.exports = mongoose.model('Order', orderSchema);
