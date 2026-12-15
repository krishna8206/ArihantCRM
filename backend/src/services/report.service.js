const Lead = require('../models/Lead.model');
const Customer = require('../models/Customer.model');
const Order = require('../models/Order.model');
const Transaction = require('../models/Transaction.model');
const LedgerAccount = require('../models/LedgerAccount.model');
const SystemConfig = require('../models/SystemConfig.model');
const { buildExcelBuffer } = require('../utils/excelHandler');
const { buildPdfBuffer } = require('../utils/pdfGenerator');

function buildDateRange(startDate, endDate) {
  if (!startDate && !endDate) return null;
  const range = {};
  if (startDate) range.$gte = new Date(startDate);
  if (endDate) range.$lte = new Date(endDate);
  return range;
}

async function getLeadPerformanceReport(filters = {}) {
  const match = { isDeleted: false };
  const dateRange = buildDateRange(filters.startDate, filters.endDate);
  if (dateRange) match.leadCreationDate = dateRange;
  if (filters.leadCategory) match.category = filters.leadCategory;
  if (filters.leadStage) match.currentStage = filters.leadStage;

  const leads = await Lead.find(match).sort({ leadCreationDate: -1 }).lean();

  if (filters.format === 'excel') {
    return buildExcelBuffer({
      sheetName: 'Lead Report',
      columns: [
        { header: 'Lead Name', key: 'leadName', width: 22 },
        { header: 'Company', key: 'companyName', width: 22 },
        { header: 'Category', key: 'category', width: 16 },
        { header: 'Stage', key: 'currentStage', width: 22 },
        { header: 'Response (mins)', key: 'responseTimeMinutes', width: 16 },
        { header: 'Created', key: 'createdAt', width: 14 },
      ],
      rows: leads.map((l) => ({
        leadName: l.leadName,
        companyName: l.companyName,
        category: l.category,
        currentStage: l.currentStage,
        responseTimeMinutes: l.responseTimeMinutes ?? '-',
        createdAt: new Date(l.leadCreationDate).toISOString().split('T')[0],
      })),
    });
  }

  if (filters.format === 'pdf') {
    const cfg = await SystemConfig.findOne({ singletonKey: 'GLOBAL' }).select('companyName').lean();
    return buildPdfBuffer({
      companyName: cfg?.companyName,
      title: 'Lead Performance Report',
      metadata: [['Total Records', leads.length]],
      columns: [
        { header: 'Lead', key: 'leadName' },
        { header: 'Company', key: 'companyName' },
        { header: 'Category', key: 'category' },
        { header: 'Stage', key: 'currentStage' },
        { header: 'Resp(m)', key: 'responseTimeMinutes' },
      ],
      rows: leads.map((l) => ({
        leadName: l.leadName,
        companyName: l.companyName || '-',
        category: l.category,
        currentStage: l.currentStage,
        responseTimeMinutes: l.responseTimeMinutes ?? '-',
      })),
    });
  }

  return { total: leads.length, records: leads };
}

async function getOrderPerformanceReport(filters = {}) {
  const match = { isDeleted: false };
  const dateRange = buildDateRange(filters.startDate, filters.endDate);
  if (dateRange) match.orderDate = dateRange;
  if (filters.orderStatus) match.currentStatus = filters.orderStatus;
  if (filters.vendorId) match.assignedVendor = filters.vendorId;
  if (filters.customerName) {
    const escapeRegex = (val) => val.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const nameRegex = { $regex: escapeRegex(filters.customerName), $options: 'i' };
    const matchedCustomers = await Customer.find({
      isDeleted: false,
      $or: [{ customerName: nameRegex }, { companyName: nameRegex }],
    })
      .select('customerName companyName mobile email')
      .lean();

    const orConditions = [{ customerName: nameRegex }];
    for (const cust of matchedCustomers) {
      if (cust.companyName) {
        orConditions.push({ customerName: { $regex: `^${escapeRegex(cust.companyName)}$`, $options: 'i' } });
      }
      if (cust.customerName) {
        orConditions.push({ customerName: { $regex: `^${escapeRegex(cust.customerName)}$`, $options: 'i' } });
      }
      if (cust.mobile) orConditions.push({ mobile: cust.mobile });
      if (cust.email) orConditions.push({ email: cust.email });
    }
    match.$or = orConditions;
  }

  const orders = await Order.find(match)
    .populate('assignedVendor', 'vendorName')
    .sort({ orderDate: -1 })
    .lean();

  if (filters.format === 'excel') {
    return buildExcelBuffer({
      sheetName: 'Order Report',
      columns: [
        { header: 'Order No', key: 'orderNumber', width: 18 },
        { header: 'Customer', key: 'customerName', width: 22 },
        { header: 'Vendor', key: 'vendorName', width: 20 },
        { header: 'Status', key: 'currentStatus', width: 16 },
        { header: 'Amount', key: 'totalAmount', width: 14 },
        { header: 'Order Date', key: 'orderDate', width: 14 },
      ],
      rows: orders.map((o) => ({
        orderNumber: o.orderNumber,
        customerName: o.customerName,
        vendorName: o.assignedVendor ? o.assignedVendor.vendorName : '-',
        currentStatus: o.currentStatus,
        totalAmount: o.pricingInformation ? o.pricingInformation.totalAmount : 0,
        orderDate: new Date(o.orderDate).toISOString().split('T')[0],
      })),
    });
  }

  if (filters.format === 'pdf') {
    const cfg = await SystemConfig.findOne({ singletonKey: 'GLOBAL' }).select('companyName').lean();
    return buildPdfBuffer({
      companyName: cfg?.companyName,
      title: 'Order Performance Report',
      metadata: [['Total Orders', orders.length]],
      columns: [
        { header: 'Order No', key: 'orderNumber' },
        { header: 'Customer', key: 'customerName' },
        { header: 'Vendor', key: 'vendorName' },
        { header: 'Status', key: 'currentStatus' },
        { header: 'Amount', key: 'totalAmount' },
      ],
      rows: orders.map((o) => ({
        orderNumber: o.orderNumber,
        customerName: o.customerName,
        vendorName: o.assignedVendor ? o.assignedVendor.vendorName : '-',
        currentStatus: o.currentStatus,
        totalAmount: o.pricingInformation ? o.pricingInformation.totalAmount : 0,
      })),
    });
  }

  return { total: orders.length, records: orders };
}

async function getLedgerPerformanceReport(filters = {}) {
  const txMatch = {};
  const dateRange = buildDateRange(filters.startDate, filters.endDate);
  if (dateRange) txMatch.transactionDate = dateRange;
  if (filters.accountId) txMatch.ledgerAccount = filters.accountId;
  if (filters.transactionType === 'debit') txMatch.debitAmount = { $gt: 0 };
  if (filters.transactionType === 'credit') txMatch.creditAmount = { $gt: 0 };

  if (filters.accountType && !filters.accountId) {
    const accounts = await LedgerAccount.find({ accountType: filters.accountType }).select('_id');
    txMatch.ledgerAccount = { $in: accounts.map((a) => a._id) };
  }

  const transactions = await Transaction.find(txMatch)
    .populate('ledgerAccount', 'accountName accountType')
    .sort({ transactionDate: -1 })
    .lean();

  if (filters.format === 'excel') {
    return buildExcelBuffer({
      sheetName: 'Ledger Report',
      columns: [
        { header: 'Date', key: 'date', width: 14 },
        { header: 'Account', key: 'accountName', width: 22 },
        { header: 'Type', key: 'accountType', width: 12 },
        { header: 'Description', key: 'description', width: 28 },
        { header: 'Debit', key: 'debitAmount', width: 14 },
        { header: 'Credit', key: 'creditAmount', width: 14 },
        { header: 'Balance', key: 'runningBalance', width: 14 },
      ],
      rows: transactions.map((t) => ({
        date: new Date(t.transactionDate).toISOString().split('T')[0],
        accountName: t.ledgerAccount ? t.ledgerAccount.accountName : '-',
        accountType: t.ledgerAccount ? t.ledgerAccount.accountType : '-',
        description: t.description,
        debitAmount: t.debitAmount,
        creditAmount: t.creditAmount,
        runningBalance: t.runningBalance,
      })),
    });
  }

  if (filters.format === 'pdf') {
    const cfg = await SystemConfig.findOne({ singletonKey: 'GLOBAL' }).select('companyName').lean();
    return buildPdfBuffer({
      companyName: cfg?.companyName,
      title: 'Ledger Transactions Report',
      metadata: [['Total Transactions', transactions.length]],
      columns: [
        { header: 'Date', key: 'date' },
        { header: 'Account', key: 'accountName' },
        { header: 'Type', key: 'accountType' },
        { header: 'Debit', key: 'debitAmount' },
        { header: 'Credit', key: 'creditAmount' },
        { header: 'Balance', key: 'runningBalance' },
      ],
      rows: transactions.map((t) => ({
        date: new Date(t.transactionDate).toISOString().split('T')[0],
        accountName: t.ledgerAccount ? t.ledgerAccount.accountName : '-',
        accountType: t.ledgerAccount ? t.ledgerAccount.accountType : '-',
        debitAmount: t.debitAmount,
        creditAmount: t.creditAmount,
        runningBalance: t.runningBalance,
      })),
    });
  }

  return { total: transactions.length, records: transactions };
}

module.exports = {
  getLeadPerformanceReport,
  getOrderPerformanceReport,
  getLedgerPerformanceReport,
};
