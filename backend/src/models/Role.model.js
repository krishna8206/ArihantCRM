const mongoose = require('mongoose');
const { MODULES, ALL_PERMISSIONS } = require('../config/constants');

const permissionEnum = {
  type: [String],
  enum: ALL_PERMISSIONS,
  default: [],
};

const roleSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    isSystemRole: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    permissions: {
      [MODULES.LEADS]: permissionEnum,
      [MODULES.CUSTOMERS]: permissionEnum,
      [MODULES.ORDERS]: permissionEnum,
      [MODULES.VENDORS]: permissionEnum,
      [MODULES.LEDGER]: permissionEnum,
      [MODULES.DASHBOARD]: permissionEnum,
      [MODULES.REPORTS]: permissionEnum,
      [MODULES.NOTIFICATIONS]: permissionEnum,
      [MODULES.COMMUNICATIONS]: permissionEnum,
      [MODULES.ADMIN]: permissionEnum,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Role', roleSchema);
