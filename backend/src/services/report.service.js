const Lead = require('../models/Lead.model');
const LeadActivityLog = require('../models/LeadActivityLog.model');
const AuditLog = require('../models/AuditLog.model');
const Customer = require('../models/Customer.model');
const Order = require('../models/Order.model');
const Transaction = require('../models/Transaction.model');
const LedgerAccount = require('../models/LedgerAccount.model');
const SystemConfig = require('../models/SystemConfig.model');
const { buildExcelBuffer, buildMultiSheetExcelBuffer } = require('../utils/excelHandler');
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

function formatLocalDateKey(date) {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
}

function resolveAuditEntityLabel(log) {
  const details = log?.details || {};
  return (
    details.orderNumber ||
    details.customerName ||
    details.companyName ||
    details.leadName ||
    details.accountName ||
    details.vendorName ||
    details.email ||
    details.name ||
    (log.entityId ? String(log.entityId) : '-')
  );
}

async function getDailyClosingSnapshotReport(filters = {}) {
  const targetDate = filters.date ? new Date(filters.date) : new Date();
  const dayStart = new Date(targetDate);
  dayStart.setHours(0, 0, 0, 0);
  const dayEnd = new Date(targetDate);
  dayEnd.setHours(23, 59, 59, 999);
  const reportDateKey = formatLocalDateKey(dayStart);

  const [
    openLeads,
    openOrders,
    newLeadsTodayList,
    ordersCreatedTodayList,
    ordersCompletedTodayList,
    leadLogsToday,
    auditLogsToday,
    ledgerAccounts,
  ] = await Promise.all([
    Lead.find({
      isDeleted: false,
      category: { $nin: ['Converted Lead', 'Lost Lead'] },
      currentStage: { $not: /converted/i },
    })
      .sort({ currentStage: 1, stageEnteredAt: 1 })
      .lean(),
    Order.find({
      isDeleted: false,
      currentStatus: { $nin: ['Delivered', 'Cancelled'] },
    })
      .populate('assignedVendor', 'vendorName mobileNumber')
      .sort({ currentStatus: 1, orderDate: -1 })
      .lean(),
    Lead.find({
      isDeleted: false,
      leadCreationDate: { $gte: dayStart, $lte: dayEnd },
    })
      .populate('createdBy', 'name email')
      .sort({ leadCreationDate: -1 })
      .lean(),
    Order.find({
      isDeleted: false,
      orderDate: { $gte: dayStart, $lte: dayEnd },
    })
      .populate('assignedVendor', 'vendorName')
      .populate('createdBy', 'name email')
      .sort({ orderDate: -1 })
      .lean(),
    Order.find({
      isDeleted: false,
      currentStatus: { $in: ['Completed', 'Delivered'] },
      updatedAt: { $gte: dayStart, $lte: dayEnd },
    })
      .populate('createdBy', 'name email')
      .sort({ updatedAt: -1 })
      .lean(),
    LeadActivityLog.find({
      createdAt: { $gte: dayStart, $lte: dayEnd },
    })
      .populate('lead', 'leadName companyName')
      .populate('performedBy', 'name email')
      .sort({ createdAt: -1 })
      .lean(),
    AuditLog.find({
      createdAt: { $gte: dayStart, $lte: dayEnd },
    })
      .populate('actor', 'name email')
      .sort({ createdAt: -1 })
      .limit(200)
      .lean(),
    LedgerAccount.find({ isActive: true }).sort({ accountType: 1, accountName: 1 }).lean(),
  ]);

  const openPurchases = openOrders.filter((o) => Boolean(o.assignedVendor));
  const receivableAccounts = ledgerAccounts.filter(
    (a) => a.accountType === 'Customer' && Number(a.currentBalance || 0) > 0
  );
  const payableAccounts = ledgerAccounts.filter(
    (a) => a.accountType === 'Vendor' && Number(a.currentBalance || 0) > 0
  );
  const nonZeroLedgerAccounts = ledgerAccounts.filter((a) => Number(a.currentBalance || 0) !== 0);

  const totalReceivables = receivableAccounts.reduce(
    (sum, a) => sum + Number(a.currentBalance || 0),
    0
  );
  const totalPayables = payableAccounts.reduce(
    (sum, a) => sum + Number(a.currentBalance || 0),
    0
  );

  const stageChangeLogs = leadLogsToday.filter((l) => l.activityType === 'STAGE_CHANGED');

  const summary = {
    reportDate: reportDateKey,
    openLeadsCount: openLeads.length,
    newLeadsToday: newLeadsTodayList.length,
    stageChangesToday: stageChangeLogs.length,
    openOrdersCount: openOrders.length,
    ordersCreatedToday: ordersCreatedTodayList.length,
    ordersCompletedToday: ordersCompletedTodayList.length,
    openPurchasesCount: openPurchases.length,
    totalReceivables: Number(totalReceivables.toFixed(2)),
    totalPayables: Number(totalPayables.toFixed(2)),
  };

  const todayRecords = [
    ...newLeadsTodayList.map((l) => ({
      recordType: 'New Lead',
      timestamp: l.leadCreationDate || l.createdAt,
      refOrStage: l.currentStage,
      party: l.companyName || l.leadName || '-',
      contact: l.contactPerson || l.leadName || '-',
      mobile: l.mobileNumber || '-',
      items: l.productName || l.requirementDetails || '-',
      qty: l.quantity || '-',
      amount: 0,
      createdBy: l.createdBy?.name || l.createdBy?.email || '-',
    })),
    ...ordersCreatedTodayList.map((o) => ({
      recordType: 'New Order',
      timestamp: o.orderDate || o.createdAt,
      refOrStage: `${o.orderNumber} (${o.currentStatus})`,
      party: o.companyDetails || o.customerName || '-',
      contact: o.customerName || '-',
      mobile: o.contactInformation?.mobileNumber || '-',
      items: o.productOrServiceDetails || '-',
      qty: o.quantity ?? 0,
      amount: o.pricingInformation?.totalAmount ?? 0,
      createdBy: o.createdBy?.name || o.createdBy?.email || '-',
    })),
    ...ordersCompletedTodayList.map((o) => ({
      recordType: `Order ${o.currentStatus}`,
      timestamp: o.deliveredAt || o.updatedAt,
      refOrStage: o.orderNumber,
      party: o.companyDetails || o.customerName || '-',
      contact: o.customerName || '-',
      mobile: o.contactInformation?.mobileNumber || '-',
      items: o.productOrServiceDetails || '-',
      qty: o.quantity ?? 0,
      amount: o.pricingInformation?.totalAmount ?? 0,
      createdBy: o.createdBy?.name || o.createdBy?.email || '-',
    })),
  ].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  const dailyActivity = [
    ...leadLogsToday.map((log) => ({
      timestamp: log.createdAt,
      user: log.performedBy?.name || log.performedBy?.email || 'System',
      module: 'leads',
      action: log.activityType,
      entity: log.lead?.companyName || log.lead?.leadName || '-',
      details:
        log.fromStage && log.toStage
          ? `${log.fromStage} → ${log.toStage}${log.remarks ? ` (${log.remarks})` : ''}`
          : log.remarks || '-',
    })),
    ...auditLogsToday.map((log) => ({
      timestamp: log.createdAt,
      user: log.actor?.name || log.actor?.email || 'System',
      module: log.module,
      action: log.action,
      entity: resolveAuditEntityLabel(log),
      details: log.details ? JSON.stringify(log.details) : '-',
    })),
  ].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  const openLeadsByStageText =
    Object.entries(
      openLeads.reduce((acc, l) => {
        acc[l.currentStage] = (acc[l.currentStage] || 0) + 1;
        return acc;
      }, {})
    )
      .map(([st, cnt]) => `${st}: ${cnt}`)
      .join(' | ') || '-';

  const newLeadsSummaryText =
    newLeadsTodayList
      .map((l) => `${l.companyName || l.leadName} (${l.currentStage})`)
      .join(' | ') || '-';

  const stageChangesSummaryText =
    stageChangeLogs
      .map(
        (l) =>
          `${l.lead?.companyName || l.lead?.leadName || '-'}: ${l.fromStage} → ${l.toStage}`
      )
      .join(' | ') || '-';

  const openOrdersSummaryText =
    openOrders
      .map((o) => `${o.orderNumber} (${o.companyDetails || o.customerName})`)
      .join(' | ') || '-';

  const newOrdersSummaryText =
    ordersCreatedTodayList
      .map(
        (o) =>
          `${o.orderNumber} — ${o.companyDetails || o.customerName} (${o.productOrServiceDetails || '-'})`
      )
      .join(' | ') || '-';

  const completedOrdersSummaryText =
    ordersCompletedTodayList
      .map((o) => `${o.orderNumber} — ${o.companyDetails || o.customerName}`)
      .join(' | ') || '-';

  const openPurchasesSummaryText =
    openPurchases
      .map(
        (o) =>
          `${o.orderNumber} — ${o.assignedVendor?.vendorName || '-'} (${o.vendorOrderStatus || 'Not Purchased'})`
      )
      .join(' | ') || '-';

  const receivablesSummaryText =
    receivableAccounts
      .map((a) => `${a.companyName || a.accountName}: ₹${Number(a.currentBalance).toLocaleString('en-IN')}`)
      .join(' | ') || '-';

  const payablesSummaryText =
    payableAccounts
      .map((a) => `${a.companyName || a.accountName}: ₹${Number(a.currentBalance).toLocaleString('en-IN')}`)
      .join(' | ') || '-';

  if (filters.format === 'excel') {
    const now = new Date();
    return buildMultiSheetExcelBuffer([
      {
        sheetName: 'Daily Summary',
        columns: [
          { header: 'Metric', key: 'metric', width: 32 },
          { header: 'Value', key: 'value', width: 18 },
          { header: 'Details / Parties / Reference', key: 'details', width: 70 },
        ],
        rows: [
          { metric: 'Report Date', value: summary.reportDate, details: 'Closing snapshot (local date)' },
          {
            metric: 'Open Leads (Pending by Stage)',
            value: summary.openLeadsCount,
            details: openLeadsByStageText,
          },
          { metric: 'New Leads Today', value: summary.newLeadsToday, details: newLeadsSummaryText },
          {
            metric: 'Lead Stage Changes Today',
            value: summary.stageChangesToday,
            details: stageChangesSummaryText,
          },
          {
            metric: 'Open Orders (Active)',
            value: summary.openOrdersCount,
            details: openOrdersSummaryText,
          },
          {
            metric: 'New Orders Created Today',
            value: summary.ordersCreatedToday,
            details: newOrdersSummaryText,
          },
          {
            metric: 'Orders Completed / Delivered Today',
            value: summary.ordersCompletedToday,
            details: completedOrdersSummaryText,
          },
          {
            metric: 'Open Vendor Purchases',
            value: summary.openPurchasesCount,
            details: openPurchasesSummaryText,
          },
          {
            metric: 'Total Receivables (INR)',
            value: summary.totalReceivables,
            details: receivablesSummaryText,
          },
          {
            metric: 'Total Payables (INR)',
            value: summary.totalPayables,
            details: payablesSummaryText,
          },
        ],
      },
      {
        sheetName: 'Today Leads & Orders',
        columns: [
          { header: 'Record Type', key: 'recordType', width: 18 },
          { header: 'Time', key: 'time', width: 20 },
          { header: 'Order # / Stage', key: 'refOrStage', width: 24 },
          { header: 'Company / Party', key: 'party', width: 26 },
          { header: 'Contact Person', key: 'contact', width: 20 },
          { header: 'Mobile', key: 'mobile', width: 16 },
          { header: 'Items / Product', key: 'items', width: 32 },
          { header: 'Qty / Size', key: 'qty', width: 14 },
          { header: 'Amount (INR)', key: 'amount', width: 14 },
          { header: 'Created By', key: 'createdBy', width: 20 },
        ],
        rows: todayRecords.map((r) => ({
          recordType: r.recordType,
          time: new Date(r.timestamp).toLocaleString('en-IN'),
          refOrStage: r.refOrStage,
          party: r.party,
          contact: r.contact,
          mobile: r.mobile,
          items: r.items,
          qty: r.qty,
          amount: r.amount,
          createdBy: r.createdBy,
        })),
      },
      {
        sheetName: 'Daily Activity (All Users)',
        columns: [
          { header: 'Time', key: 'time', width: 22 },
          { header: 'User', key: 'user', width: 22 },
          { header: 'Module', key: 'module', width: 14 },
          { header: 'Action', key: 'action', width: 22 },
          { header: 'Party / Entity', key: 'entity', width: 26 },
          { header: 'Details', key: 'details', width: 45 },
        ],
        rows: dailyActivity.map((a) => ({
          time: new Date(a.timestamp).toLocaleString('en-IN'),
          user: a.user,
          module: a.module,
          action: a.action,
          entity: a.entity,
          details: a.details,
        })),
      },
      {
        sheetName: 'Open Leads by Stage',
        columns: [
          { header: 'Stage', key: 'stage', width: 24 },
          { header: 'Company / Party', key: 'company', width: 26 },
          { header: 'Contact Person', key: 'contact', width: 20 },
          { header: 'Mobile', key: 'mobile', width: 16 },
          { header: 'Items / Product', key: 'product', width: 30 },
          { header: 'Qty / Size', key: 'qty', width: 18 },
          { header: 'Category', key: 'category', width: 16 },
          { header: 'Follow-Up Date', key: 'followUp', width: 16 },
          { header: 'Days Pending', key: 'daysPending', width: 14 },
        ],
        rows: openLeads.map((l) => ({
          stage: l.currentStage,
          company: l.companyName || l.leadName || '-',
          contact: l.contactPerson || l.leadName || '-',
          mobile: l.mobileNumber || '-',
          product: l.productName || l.requirementDetails || '-',
          qty: l.quantity || '-',
          category: l.category || '-',
          followUp: l.followUpDate ? new Date(l.followUpDate).toISOString().split('T')[0] : '-',
          daysPending: Math.max(
            0,
            Math.floor((now - new Date(l.stageEnteredAt || l.leadCreationDate)) / 86400000)
          ),
        })),
      },
      {
        sheetName: 'Open Orders & Purchases',
        columns: [
          { header: 'Order Status', key: 'status', width: 18 },
          { header: 'Order #', key: 'orderNumber', width: 18 },
          { header: 'Company / Customer', key: 'customer', width: 26 },
          { header: 'Mobile', key: 'mobile', width: 16 },
          { header: 'Items / Product', key: 'product', width: 32 },
          { header: 'Qty', key: 'qty', width: 10 },
          { header: 'Total (INR)', key: 'total', width: 14 },
          { header: 'Assigned Vendor', key: 'vendor', width: 22 },
          { header: 'Vendor Status', key: 'vendorStatus', width: 18 },
          { header: 'Expected Delivery', key: 'expected', width: 16 },
        ],
        rows: openOrders.map((o) => ({
          status: o.currentStatus,
          orderNumber: o.orderNumber,
          customer: o.companyDetails || o.customerName || '-',
          mobile: o.contactInformation?.mobileNumber || '-',
          product: o.productOrServiceDetails || '-',
          qty: o.quantity ?? 0,
          total: o.pricingInformation?.totalAmount ?? 0,
          vendor: o.assignedVendor?.vendorName || '-',
          vendorStatus: o.vendorOrderStatus || '-',
          expected: o.expectedDeliveryDate
            ? new Date(o.expectedDeliveryDate).toISOString().split('T')[0]
            : '-',
        })),
      },
      {
        sheetName: 'Receivables & Payables',
        columns: [
          { header: 'Account Type', key: 'accountType', width: 16 },
          { header: 'Party / Company', key: 'party', width: 28 },
          { header: 'Mobile', key: 'mobile', width: 16 },
          { header: 'Total Debit (INR)', key: 'totalDebit', width: 16 },
          { header: 'Total Credit (INR)', key: 'totalCredit', width: 16 },
          { header: 'Current Balance (INR)', key: 'currentBalance', width: 20 },
          { header: 'Status', key: 'status', width: 16 },
        ],
        rows: nonZeroLedgerAccounts.map((a) => {
          const bal = Number(a.currentBalance || 0);
          let status = 'Settled';
          if (bal > 0) status = a.accountType === 'Customer' ? 'Receivable' : 'Payable';
          else if (bal < 0) status = a.accountType === 'Customer' ? 'Advance' : 'Advance Paid';
          return {
            accountType: a.accountType,
            party: a.companyName || a.accountName,
            mobile: a.mobileNumber || '-',
            totalDebit: a.totalDebit ?? 0,
            totalCredit: a.totalCredit ?? 0,
            currentBalance: bal,
            status,
          };
        }),
      },
    ]);
  }

  return {
    summary,
    todayRecords,
    dailyActivity,
    openLeads,
    openOrders,
    ledgerBalances: nonZeroLedgerAccounts,
  };
}

module.exports = {
  getLeadPerformanceReport,
  getOrderPerformanceReport,
  getLedgerPerformanceReport,
  getDailyClosingSnapshotReport,
};
