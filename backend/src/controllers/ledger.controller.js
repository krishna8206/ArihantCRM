const ledgerService = require('../services/ledger.service');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { MODULES } = require('../config/constants');
const { logActivity } = require('../utils/auditLogger');

const createAccount = asyncHandler(async (req, res) => {
  const account = await ledgerService.createAccount(req.body, req.user._id);
  await logActivity({
    actor: req.user._id,
    module: MODULES.LEDGER,
    action: 'LEDGER_ACCOUNT_CREATED',
    entityId: account._id,
    details: { accountName: account.accountName, accountType: account.accountType },
    ipAddress: req.ip,
  });
  return ApiResponse.send(res, 201, account, 'Ledger account created');
});

const listAccounts = asyncHandler(async (req, res) => {
  const { accounts, meta } = await ledgerService.listAccounts(req.query);
  return ApiResponse.send(res, 200, accounts, 'Ledger accounts retrieved', meta);
});

const getAccountById = asyncHandler(async (req, res) => {
  const data = await ledgerService.getAccountById(req.params.id, req.query);
  return ApiResponse.send(res, 200, data, 'Ledger account statement retrieved');
});

const updateAccount = asyncHandler(async (req, res) => {
  const account = await ledgerService.updateAccount(req.params.id, req.body);
  await logActivity({
    actor: req.user._id,
    module: MODULES.LEDGER,
    action: 'LEDGER_ACCOUNT_UPDATED',
    entityId: account._id,
    details: { accountName: account.accountName },
    ipAddress: req.ip,
  });
  return ApiResponse.send(res, 200, account, 'Ledger account updated');
});

const recordTransaction = asyncHandler(async (req, res) => {
  const result = await ledgerService.recordTransaction(req.body, req.user._id);
  await logActivity({
    actor: req.user._id,
    module: MODULES.LEDGER,
    action: 'TRANSACTION_RECORDED',
    entityId: result.transaction?._id || req.body.accountId,
    details: {
      debitAmount: req.body.debitAmount || 0,
      creditAmount: req.body.creditAmount || 0,
      description: req.body.description,
    },
    ipAddress: req.ip,
  });
  return ApiResponse.send(res, 201, result, 'Transaction recorded successfully');
});

const listTransactions = asyncHandler(async (req, res) => {
  const { transactions, meta } = await ledgerService.listTransactions(req.query);
  return ApiResponse.send(res, 200, transactions, 'Transactions retrieved', meta);
});

const getLedgerSummary = asyncHandler(async (_req, res) => {
  const summary = await ledgerService.getLedgerSummary();
  return ApiResponse.send(res, 200, summary, 'Ledger summary retrieved');
});

const exportStatementExcel = asyncHandler(async (req, res) => {
  const buffer = await ledgerService.exportAccountStatementExcel(req.params.id, req.query);
  await logActivity({
    actor: req.user._id,
    module: MODULES.LEDGER,
    action: 'LEDGER_STATEMENT_EXPORTED',
    entityId: req.params.id,
    details: { format: 'excel' },
    ipAddress: req.ip,
  });
  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  res.setHeader('Content-Disposition', `attachment; filename="ledger-${req.params.id}.xlsx"`);
  return res.status(200).send(Buffer.from(buffer));
});

const exportStatementPdf = asyncHandler(async (req, res) => {
  const buffer = await ledgerService.exportAccountStatementPdf(req.params.id, req.query);
  await logActivity({
    actor: req.user._id,
    module: MODULES.LEDGER,
    action: 'LEDGER_STATEMENT_EXPORTED',
    entityId: req.params.id,
    details: { format: 'pdf' },
    ipAddress: req.ip,
  });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="ledger-${req.params.id}.pdf"`);
  return res.status(200).send(buffer);
});

module.exports = {
  createAccount,
  listAccounts,
  getAccountById,
  updateAccount,
  recordTransaction,
  listTransactions,
  getLedgerSummary,
  exportStatementExcel,
  exportStatementPdf,
};
