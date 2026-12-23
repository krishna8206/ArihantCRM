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
      required: true,
      trim: true,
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
        required: true,
        trim: true,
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
      required: true,
      trim: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 0,
    },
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
