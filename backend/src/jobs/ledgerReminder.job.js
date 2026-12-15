const LedgerAccount = require('../models/LedgerAccount.model');
const SystemConfig = require('../models/SystemConfig.model');
const notificationService = require('../services/notification.service');
const env = require('../config/env');

async function runLedgerReminderCheck() {
  const config = await SystemConfig.findOne({ singletonKey: 'GLOBAL' });
  const overdueDays =
    (config && config.ledgerOverdueReminderDays) || env.cron.ledgerOverdueDays;
  const cutoff = new Date(Date.now() - overdueDays * 86400000);

  const accounts = await LedgerAccount.find({
    isActive: true,
    currentBalance: { $gt: 0 },
    lastTransactionAt: { $lte: cutoff },
  });

  const dateTag = new Date().toISOString().split('T')[0];

  for (const acc of accounts) {
    const label = acc.accountType === 'Customer' ? 'Receivable' : 'Payable';
    await notificationService.createNotificationIfNew({
      recipient: acc.createdBy || null,
      type: 'LEDGER_REMINDER',
      title: `${label} Reminder: ${acc.accountName}`,
      message: `Outstanding balance of ${acc.currentBalance} with no transaction in the last ${overdueDays} days.`,
      entityType: 'LedgerAccount',
      entityId: acc._id,
      dedupeKey: `LEDGER_REMINDER:${acc._id}:${dateTag}`,
    });
  }
}

module.exports = { runLedgerReminderCheck };
