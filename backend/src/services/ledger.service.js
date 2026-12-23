const LedgerAccount = require('../models/LedgerAccount.model');
const Transaction = require('../models/Transaction.model');
const SystemConfig = require('../models/SystemConfig.model');
const ApiError = require('../utils/ApiError');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const { buildExcelBuffer } = require('../utils/excelHandler');
const { buildPdfBuffer } = require('../utils/pdfGenerator');

function buildDateRangeFilter(startDate, endDate) {
  const range = {};
  if (startDate) range.$gte = new Date(startDate);
  if (endDate) {
    const end = new Date(endDate);
    end.setUTCHours(23, 59, 59, 999);
    range.$lte = end;
  }
  return range;
}

async function createAccount(payload, actorId) {
  const opening = Number(payload.openingBalance || 0);
  return LedgerAccount.create({
    ...payload,
    openingBalance: opening,
    currentBalance: opening,
    createdBy: actorId,
  });
}

async function listAccounts(query = {}) {
  const { page, limit, skip, sort } = parsePagination(query, { sortBy: 'accountName', sortOrder: 'asc' });
  const filter = {};

  if (query.accountType) filter.accountType = query.accountType;
  if (query.isActive !== undefined) {
    filter.isActive = query.isActive === 'true' || query.isActive === true;
  }
  if (query.search) {
    filter.$or = [
      { accountName: { $regex: query.search, $options: 'i' } },
      { companyName: { $regex: query.search, $options: 'i' } },
      { mobileNumber: { $regex: query.search, $options: 'i' } },
    ];
  }

  const [accounts, total] = await Promise.all([
    LedgerAccount.find(filter).populate('linkedVendor', 'vendorName').sort(sort).skip(skip).limit(limit),
    LedgerAccount.countDocuments(filter),
  ]);

  return { accounts, meta: buildPaginationMeta(total, page, limit) };
}

async function getAccountById(accountId, query = {}) {
  const account = await LedgerAccount.findById(accountId).populate('linkedVendor', 'vendorName');
  if (!account) throw new ApiError(404, 'Ledger account not found.');

  const txFilter = { ledgerAccount: account._id };
  if (query.startDate || query.endDate) {
    txFilter.transactionDate = buildDateRangeFilter(query.startDate, query.endDate);
  }

  const transactions = await Transaction.find(txFilter)
    .populate('linkedOrder', 'orderNumber')
    .sort({ transactionDate: -1, createdAt: -1 });

  return { account, transactions };
}

async function updateAccount(accountId, payload) {
  const account = await LedgerAccount.findByIdAndUpdate(accountId, payload, {
    new: true,
    runValidators: true,
  });
  if (!account) throw new ApiError(404, 'Ledger account not found.');
  return account;
}

async function recordTransaction(payload, actorId) {
  const account = await LedgerAccount.findById(payload.ledgerAccountId);
  if (!account) throw new ApiError(404, 'Ledger account not found.');

  const debit = Number(payload.debitAmount || 0);
  const credit = Number(payload.creditAmount || 0);

  // Customer: Debit increases receivable (+), Credit reduces receivable (-)
  // Vendor: Credit increases payable (+), Debit reduces payable (-)
  const balanceDelta =
    account.accountType === 'Customer' ? debit - credit : credit - debit;

  const updatedAccount = await LedgerAccount.findOneAndUpdate(
    { _id: account._id },
    {
      $inc: {
        currentBalance: balanceDelta,
        totalDebit: debit,
        totalCredit: credit,
      },
      $set: {
        lastTransactionAt: payload.transactionDate || new Date(),
      },
    },
    { new: true }
  );

  const transaction = await Transaction.create({
    ledgerAccount: account._id,
    transactionDate: payload.transactionDate || new Date(),
    transactionReference: payload.transactionReference || '',
    description: payload.description,
    debitAmount: debit,
    creditAmount: credit,
    paymentMode: payload.paymentMode || 'Bank Transfer',
    remarks: payload.remarks || '',
    runningBalance: updatedAccount.currentBalance,
    linkedOrder: payload.linkedOrder || null,
    createdBy: actorId,
  });

  return { transaction, account: updatedAccount };
}

async function listTransactions(query = {}) {
  const { page, limit, skip } = parsePagination(query, { sortBy: 'transactionDate' });
  const filter = {};

  if (query.ledgerAccountId) filter.ledgerAccount = query.ledgerAccountId;
  if (query.paymentMode) filter.paymentMode = query.paymentMode;
  if (query.startDate || query.endDate) {
    filter.transactionDate = buildDateRangeFilter(query.startDate, query.endDate);
  }

  const [transactions, total] = await Promise.all([
    Transaction.find(filter)
      .populate('ledgerAccount', 'accountName accountType companyName')
      .sort({ transactionDate: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Transaction.countDocuments(filter),
  ]);

  return { transactions, meta: buildPaginationMeta(total, page, limit) };
}

async function getLedgerSummary() {
  const summary = await LedgerAccount.aggregate([
    { $match: { isActive: true } },
    {
      $group: {
        _id: '$accountType',
        accountCount: { $sum: 1 },
        totalBalance: { $sum: '$currentBalance' },
        totalDebit: { $sum: '$totalDebit' },
        totalCredit: { $sum: '$totalCredit' },
      },
    },
  ]);

  const customerSummary = summary.find((s) => s._id === 'Customer') || {
    accountCount: 0,
    totalBalance: 0,
    totalDebit: 0,
    totalCredit: 0,
  };
  const vendorSummary = summary.find((s) => s._id === 'Vendor') || {
    accountCount: 0,
    totalBalance: 0,
    totalDebit: 0,
    totalCredit: 0,
  };

  return {
    totalReceivables: Math.max(0, customerSummary.totalBalance),
    totalPayables: Math.max(0, vendorSummary.totalBalance),
    customerSummary,
    vendorSummary,
  };
}

async function exportAccountStatementExcel(accountId, query = {}) {
  const { account, transactions } = await getAccountById(accountId, query);

  return buildExcelBuffer({
    sheetName: `${account.accountType} Ledger`,
    columns: [
      { header: 'Date', key: 'date', width: 14 },
      { header: 'Reference', key: 'reference', width: 18 },
      { header: 'Description', key: 'description', width: 32 },
      { header: 'Payment Mode', key: 'paymentMode', width: 16 },
      { header: 'Debit', key: 'debitAmount', width: 14 },
      { header: 'Credit', key: 'creditAmount', width: 14 },
      { header: 'Balance', key: 'runningBalance', width: 14 },
    ],
    rows: transactions.map((t) => ({
      date: new Date(t.transactionDate).toISOString().split('T')[0],
      reference: t.transactionReference,
      description: t.description,
      paymentMode: t.paymentMode,
      debitAmount: t.debitAmount,
      creditAmount: t.creditAmount,
      runningBalance: t.runningBalance,
    })),
  });
}

async function exportAccountStatementPdf(accountId, query = {}) {
  const [{ account, transactions }, cfg] = await Promise.all([
    getAccountById(accountId, query),
    SystemConfig.findOne({ singletonKey: 'GLOBAL' }).select('companyName').lean(),
  ]);

  return buildPdfBuffer({
    companyName: cfg?.companyName,
    title: `${account.accountType} Ledger Statement`,
    subtitle: `Account: ${account.accountName} ${account.companyName ? `(${account.companyName})` : ''}`,
    metadata: [
      ['Account Type', account.accountType],
      ['Opening Balance', account.openingBalance],
      ['Current Balance', account.currentBalance],
      ['Total Debit', account.totalDebit],
      ['Total Credit', account.totalCredit],
    ],
    columns: [
      { header: 'Date', key: 'date' },
      { header: 'Ref', key: 'reference' },
      { header: 'Description', key: 'description' },
      { header: 'Mode', key: 'paymentMode' },
      { header: 'Debit', key: 'debitAmount' },
      { header: 'Credit', key: 'creditAmount' },
      { header: 'Balance', key: 'runningBalance' },
    ],
    rows: transactions.map((t) => ({
      date: new Date(t.transactionDate).toISOString().split('T')[0],
      reference: t.transactionReference || '-',
      description: t.description,
      paymentMode: t.paymentMode,
      debitAmount: t.debitAmount,
      creditAmount: t.creditAmount,
      runningBalance: t.runningBalance,
    })),
  });
}

module.exports = {
  createAccount,
  listAccounts,
  getAccountById,
  updateAccount,
  recordTransaction,
  listTransactions,
  getLedgerSummary,
  exportAccountStatementExcel,
  exportAccountStatementPdf,
};
