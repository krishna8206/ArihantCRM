const cron = require('node-cron');
const env = require('../config/env');
const logger = require('../config/logger');
const { runFollowUpReminderCheck } = require('./followUpReminder.job');
const { runStalledLeadCheck } = require('./stalledLead.job');
const { runOrderDelayCheck } = require('./orderDelay.job');
const { runLedgerReminderCheck } = require('./ledgerReminder.job');
const { runIndiaMartSync } = require('./indiamartSync.job');
const { runDailyClosingReport } = require('./dailyClosingReport.job');

const tasks = [];

function startCronJobs() {
  if (!env.cron.enabled || env.isTest) {
    logger.info('Cron jobs are disabled in current environment');
    return;
  }

  // Every 15 minutes: follow-up reminders
  tasks.push(
    cron.schedule('*/15 * * * *', () => {
      runFollowUpReminderCheck().catch((err) => logger.error('Follow-up cron failed', err));
    })
  );

  // Every hour: stalled leads & delayed orders
  tasks.push(
    cron.schedule('0 * * * *', () => {
      runStalledLeadCheck().catch((err) => logger.error('Stalled lead cron failed', err));
      runOrderDelayCheck().catch((err) => logger.error('Order delay cron failed', err));
      runIndiaMartSync().catch((err) => logger.error('IndiaMART sync cron failed', err));
    })
  );

  // Daily at 09:00 AM: ledger reminders
  tasks.push(
    cron.schedule('0 9 * * *', () => {
      runLedgerReminderCheck().catch((err) => logger.error('Ledger reminder cron failed', err));
    })
  );

  // Daily at 09:00 PM IST: daily closing Excel snapshot email
  tasks.push(
    cron.schedule(
      '0 21 * * *',
      () => {
        runDailyClosingReport().catch((err) =>
          logger.error('Daily 9 PM closing report cron failed', err)
        );
      },
      { timezone: 'Asia/Kolkata' }
    )
  );

  logger.info(`Started ${tasks.length} scheduled reminder cron jobs`);
}

function stopCronJobs() {
  tasks.forEach((task) => task.stop());
  tasks.length = 0;
}

module.exports = { startCronJobs, stopCronJobs };
