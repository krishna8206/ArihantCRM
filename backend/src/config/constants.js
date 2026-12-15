/**
 * Default domain constants aligned with Arihant Engineering Works PDF scope.
 */
const DEFAULT_LEAD_CATEGORIES = [
  'New Lead',
  'Hot Lead',
  'Warm Lead',
  'Cold Lead',
  'Converted Lead',
  'Lost Lead',
];

const DEFAULT_LEAD_STAGES = [
  'Enquiry Received',
  'Initial Discussion',
  'Requirement Understanding',
  'Quotation Preparation',
  'Quotation Sent',
  'Negotiation / Discussion',
  'Order Confirmation',
  'Converted / Closed',
];

const DEFAULT_ORDER_STATUSES = [
  'New Order',
  'Pending Order',
  'Processing',
  'Vendor Pending',
  'Completed',
  'Delivered',
  'Cancelled',
];

const LEDGER_ACCOUNT_TYPES = ['Customer', 'Vendor'];

const DEFAULT_LEAD_SOURCES = [
  'Direct',
  'Website',
  'Referral',
  'IndiaMART',
  'Exhibition',
  'Cold Call',
];

const DEFAULT_VENDOR_CATEGORIES = [
  'Raw Material',
  'Job Work',
  'Consumables',
  'Machining',
  'Logistics',
];

const PAYMENT_MODES = ['Cash', 'Bank Transfer', 'UPI', 'Cheque', 'NEFT/RTGS', 'Card', 'Other'];

const COMMUNICATION_CHANNELS = ['WhatsApp', 'Email'];
const COMMUNICATION_DIRECTIONS = ['Outbound', 'Inbound'];

const MODULES = {
  LEADS: 'leads',
  CUSTOMERS: 'customers',
  ORDERS: 'orders',
  VENDORS: 'vendors',
  LEDGER: 'ledger',
  DASHBOARD: 'dashboard',
  REPORTS: 'reports',
  NOTIFICATIONS: 'notifications',
  COMMUNICATIONS: 'communications',
  ADMIN: 'admin',
};

const PERMISSIONS = {
  VIEW: 'View',
  ADD: 'Add',
  EDIT: 'Edit',
  DELETE: 'Delete',
  EXPORT: 'Export',
  MANAGE: 'Manage',
};

const ALL_PERMISSIONS = Object.values(PERMISSIONS);

module.exports = {
  DEFAULT_LEAD_CATEGORIES,
  DEFAULT_LEAD_STAGES,
  DEFAULT_ORDER_STATUSES,
  DEFAULT_LEAD_SOURCES,
  DEFAULT_VENDOR_CATEGORIES,
  LEDGER_ACCOUNT_TYPES,
  PAYMENT_MODES,
  COMMUNICATION_CHANNELS,
  COMMUNICATION_DIRECTIONS,
  MODULES,
  PERMISSIONS,
  ALL_PERMISSIONS,
};
