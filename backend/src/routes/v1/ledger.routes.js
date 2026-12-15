const express = require('express');
const ledgerController = require('../../controllers/ledger.controller');
const { authenticate } = require('../../middleware/auth.middleware');
const { authorize } = require('../../middleware/rbac.middleware');
const { validate } = require('../../middleware/validate.middleware');
const { MODULES, PERMISSIONS } = require('../../config/constants');
const {
  createLedgerAccountSchema,
  updateLedgerAccountSchema,
  createTransactionSchema,
} = require('../../validators/ledger.validator');

const router = express.Router();

router.use(authenticate);

router.get('/summary', authorize(MODULES.LEDGER, PERMISSIONS.VIEW), ledgerController.getLedgerSummary);

router.get('/accounts', authorize(MODULES.LEDGER, PERMISSIONS.VIEW), ledgerController.listAccounts);
router.post(
  '/accounts',
  authorize(MODULES.LEDGER, PERMISSIONS.ADD),
  validate(createLedgerAccountSchema),
  ledgerController.createAccount
);
router.get('/accounts/:id', authorize(MODULES.LEDGER, PERMISSIONS.VIEW), ledgerController.getAccountById);
router.patch(
  '/accounts/:id',
  authorize(MODULES.LEDGER, PERMISSIONS.EDIT),
  validate(updateLedgerAccountSchema),
  ledgerController.updateAccount
);
router.get(
  '/accounts/:id/export/excel',
  authorize(MODULES.LEDGER, PERMISSIONS.EXPORT),
  ledgerController.exportStatementExcel
);
router.get(
  '/accounts/:id/export/pdf',
  authorize(MODULES.LEDGER, PERMISSIONS.EXPORT),
  ledgerController.exportStatementPdf
);

router.get(
  '/transactions',
  authorize(MODULES.LEDGER, PERMISSIONS.VIEW),
  ledgerController.listTransactions
);
router.post(
  '/transactions',
  authorize(MODULES.LEDGER, PERMISSIONS.ADD),
  validate(createTransactionSchema),
  ledgerController.recordTransaction
);

module.exports = router;
