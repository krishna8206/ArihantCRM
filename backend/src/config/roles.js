const { MODULES, PERMISSIONS, ALL_PERMISSIONS } = require('./constants');

const FULL_MODULE_ACCESS = ALL_PERMISSIONS;
const READ_ONLY_ACCESS = [PERMISSIONS.VIEW, PERMISSIONS.EXPORT];
const OPERATOR_ACCESS = [
  PERMISSIONS.VIEW,
  PERMISSIONS.ADD,
  PERMISSIONS.EDIT,
  PERMISSIONS.EXPORT,
];

/**
 * 6 Suggested User Roles from Section 7.3 of the PDF.
 */
const DEFAULT_ROLES = [
  {
    name: 'Admin',
    description: 'Full unrestricted access across all modules and system administration.',
    isSystemRole: true,
    permissions: {
      [MODULES.LEADS]: FULL_MODULE_ACCESS,
      [MODULES.CUSTOMERS]: FULL_MODULE_ACCESS,
      [MODULES.ORDERS]: FULL_MODULE_ACCESS,
      [MODULES.VENDORS]: FULL_MODULE_ACCESS,
      [MODULES.LEDGER]: FULL_MODULE_ACCESS,
      [MODULES.DASHBOARD]: FULL_MODULE_ACCESS,
      [MODULES.REPORTS]: FULL_MODULE_ACCESS,
      [MODULES.NOTIFICATIONS]: FULL_MODULE_ACCESS,
      [MODULES.COMMUNICATIONS]: FULL_MODULE_ACCESS,
      [MODULES.ADMIN]: FULL_MODULE_ACCESS,
    },
  },
  {
    name: 'Lead Management User',
    description: 'Manages leads, follow-ups, pipeline stages, and lead communication.',
    isSystemRole: true,
    permissions: {
      [MODULES.LEADS]: OPERATOR_ACCESS,
      [MODULES.CUSTOMERS]: [PERMISSIONS.VIEW, PERMISSIONS.ADD],
      [MODULES.ORDERS]: [],
      [MODULES.VENDORS]: [],
      [MODULES.LEDGER]: [],
      [MODULES.DASHBOARD]: [PERMISSIONS.VIEW],
      [MODULES.REPORTS]: READ_ONLY_ACCESS,
      [MODULES.NOTIFICATIONS]: [PERMISSIONS.VIEW, PERMISSIONS.EDIT],
      [MODULES.COMMUNICATIONS]: [PERMISSIONS.VIEW, PERMISSIONS.ADD],
      [MODULES.ADMIN]: [],
    },
  },
  {
    name: 'Order Management User',
    description: 'Manages customer orders, vendor assignments, and order communication.',
    isSystemRole: true,
    permissions: {
      [MODULES.LEADS]: [PERMISSIONS.VIEW],
      [MODULES.CUSTOMERS]: OPERATOR_ACCESS,
      [MODULES.ORDERS]: OPERATOR_ACCESS,
      [MODULES.VENDORS]: OPERATOR_ACCESS,
      [MODULES.LEDGER]: [],
      [MODULES.DASHBOARD]: [PERMISSIONS.VIEW],
      [MODULES.REPORTS]: READ_ONLY_ACCESS,
      [MODULES.NOTIFICATIONS]: [PERMISSIONS.VIEW, PERMISSIONS.EDIT],
      [MODULES.COMMUNICATIONS]: [PERMISSIONS.VIEW, PERMISSIONS.ADD],
      [MODULES.ADMIN]: [],
    },
  },
  {
    name: 'Ledger Management User',
    description: 'Manages customer/vendor ledgers, transactions, balances, and statements.',
    isSystemRole: true,
    permissions: {
      [MODULES.LEADS]: [],
      [MODULES.CUSTOMERS]: [PERMISSIONS.VIEW],
      [MODULES.ORDERS]: [PERMISSIONS.VIEW],
      [MODULES.VENDORS]: [PERMISSIONS.VIEW],
      [MODULES.LEDGER]: OPERATOR_ACCESS,
      [MODULES.DASHBOARD]: [PERMISSIONS.VIEW],
      [MODULES.REPORTS]: READ_ONLY_ACCESS,
      [MODULES.NOTIFICATIONS]: [PERMISSIONS.VIEW, PERMISSIONS.EDIT],
      [MODULES.COMMUNICATIONS]: [PERMISSIONS.VIEW, PERMISSIONS.ADD],
      [MODULES.ADMIN]: [],
    },
  },
  {
    name: 'Management / Reporting User',
    description: 'Read-only executive access to dashboards, KPIs, and analytical reports.',
    isSystemRole: true,
    permissions: {
      [MODULES.LEADS]: READ_ONLY_ACCESS,
      [MODULES.CUSTOMERS]: READ_ONLY_ACCESS,
      [MODULES.ORDERS]: READ_ONLY_ACCESS,
      [MODULES.VENDORS]: READ_ONLY_ACCESS,
      [MODULES.LEDGER]: READ_ONLY_ACCESS,
      [MODULES.DASHBOARD]: READ_ONLY_ACCESS,
      [MODULES.REPORTS]: READ_ONLY_ACCESS,
      [MODULES.NOTIFICATIONS]: [PERMISSIONS.VIEW],
      [MODULES.COMMUNICATIONS]: [PERMISSIONS.VIEW],
      [MODULES.ADMIN]: [],
    },
  },
];

module.exports = { DEFAULT_ROLES };
