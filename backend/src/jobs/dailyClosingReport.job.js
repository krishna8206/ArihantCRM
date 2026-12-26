const SystemConfig = require('../models/SystemConfig.model');
const Role = require('../models/Role.model');
const User = require('../models/User.model');
const { getDailyClosingSnapshotReport } = require('../services/report.service');
const { sendEmailMessage } = require('../services/integrations/email.provider');
const logger = require('../config/logger');

async function resolveRecipients(config) {
  const configured = (config?.dailyReportSettings?.recipients || [])
    .map((e) => String(e || '').trim())
    .filter(Boolean);
  if (configured.length > 0) return configured;

  const adminRole = await Role.findOne({ name: 'Admin' }).lean();
  if (!adminRole) return [];
  const admins = await User.find({ role: adminRole._id, isActive: true })
    .select('email')
    .lean();
  return admins.map((u) => u.email).filter(Boolean);
}

async function runDailyClosingReport({ force = false } = {}) {
  let config = await SystemConfig.findOne({ singletonKey: 'GLOBAL' });
  if (!config) {
    config = await SystemConfig.create({ singletonKey: 'GLOBAL' });
  }

  if (!force && !config.dailyReportSettings?.enabled) {
    return { skipped: true, reason: 'Daily 9:00 PM report is disabled.' };
  }

  const recipients = await resolveRecipients(config);
  if (recipients.length === 0) {
    logger.warn('Daily closing report skipped: no recipient email addresses found.');
    return { skipped: true, reason: 'No recipient email addresses configured.' };
  }

  const [snapshotJson, snapshotBuffer] = await Promise.all([
    getDailyClosingSnapshotReport({ format: 'json' }),
    getDailyClosingSnapshotReport({ format: 'excel' }),
  ]);

  const { summary } = snapshotJson;
  const subject = `${config.companyName || 'ArihantCRM'} — Daily Closing Snapshot (${summary.reportDate})`;
  const messageBody = [
    `Daily Closing Summary for ${summary.reportDate}:`,
    `- Open Leads (Pending by Stage): ${summary.openLeadsCount}`,
    `- New Leads Today: ${summary.newLeadsToday}`,
    `- Lead Stage Changes Today: ${summary.stageChangesToday}`,
    `- Open Orders (Active): ${summary.openOrdersCount}`,
    `- New Orders Today: ${summary.ordersCreatedToday}`,
    `- Orders Completed / Delivered Today: ${summary.ordersCompletedToday}`,
    `- Open Vendor Purchases: ${summary.openPurchasesCount}`,
    `- Total Receivables: INR ${summary.totalReceivables}`,
    `- Total Payables: INR ${summary.totalPayables}`,
    '',
    'Attached is the multi-sheet Excel closing snapshot (Daily Summary, Daily Activity, Open Leads by Stage, and Open Orders & Purchases) for offline reference.',
  ].join('\n');

  const filename = `daily-closing-snapshot-${summary.reportDate}.xlsx`;
  const attachment = {
    filename,
    content: Buffer.from(snapshotBuffer),
    contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  };

  const results = [];
  for (const to of recipients) {
    const res = await sendEmailMessage({
      to,
      subject,
      messageBody,
      attachments: [attachment],
      throwOnUnconfigured: force,
    });
    results.push({ to, ...res });
  }

  config.dailyReportSettings = {
    ...(config.dailyReportSettings?.toObject ? config.dailyReportSettings.toObject() : config.dailyReportSettings || {}),
    lastSentAt: new Date(),
  };
  await config.save();

  return {
    sentCount: results.length,
    recipients,
    reportDate: summary.reportDate,
    results,
  };
}

module.exports = { runDailyClosingReport };
