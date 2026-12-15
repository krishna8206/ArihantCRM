export const MODULES = {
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

export const PERMISSIONS = {
  VIEW: 'View',
  ADD: 'Add',
  EDIT: 'Edit',
  DELETE: 'Delete',
  EXPORT: 'Export',
  MANAGE: 'Manage',
};

export const ALL_PERMISSIONS = Object.values(PERMISSIONS);

export const DEFAULT_LEAD_CATEGORIES = [
  'New Lead',
  'Hot Lead',
  'Warm Lead',
  'Cold Lead',
  'Converted Lead',
  'Lost Lead',
];

export const DEFAULT_LEAD_STAGES = [
  'Enquiry Received',
  'Initial Discussion',
  'Requirement Understanding',
  'Quotation Preparation',
  'Quotation Sent',
  'Negotiation / Discussion',
  'Order Confirmation',
  'Converted / Closed',
];

export const DEFAULT_ORDER_STATUSES = [
  'New Order',
  'Pending Order',
  'Processing',
  'Vendor Pending',
  'Completed',
  'Delivered',
  'Cancelled',
];

export const DEFAULT_LEAD_SOURCES = [
  'Direct',
  'Website',
  'Referral',
  'IndiaMART',
  'Exhibition',
  'Cold Call',
];

export const DEFAULT_VENDOR_CATEGORIES = [
  'Raw Material',
  'Job Work',
  'Consumables',
  'Machining',
  'Logistics',
];

export const DEFAULT_CONFIG = {
  companyName: 'Arihant Engineering Works',
  companyPhone: '',
  companyEmail: '',
  companyWebsite: '',
  companyAddress: '',
  gstNumber: '',
  leadCategories: DEFAULT_LEAD_CATEGORIES,
  leadStages: DEFAULT_LEAD_STAGES,
  orderStatuses: DEFAULT_ORDER_STATUSES,
  leadSources: DEFAULT_LEAD_SOURCES,
  vendorCategories: DEFAULT_VENDOR_CATEGORIES,
  stalledLeadThresholdHours: 72,
  ledgerOverdueReminderDays: 30,
};

export const PAYMENT_MODES = ['Cash', 'Bank Transfer', 'UPI', 'Cheque', 'NEFT/RTGS', 'Card', 'Other'];
