const Lead = require('../models/Lead.model');
const SystemConfig = require('../models/SystemConfig.model');
const notificationService = require('../services/notification.service');
const env = require('../config/env');

async function runStalledLeadCheck() {
  const config = await SystemConfig.findOne({ singletonKey: 'GLOBAL' });
  const thresholdHours =
    (config && config.stalledLeadThresholdHours) || env.cron.stalledLeadHours;
  const terminalStage =
    (config && config.leadStages && config.leadStages[config.leadStages.length - 1]) ||
    'Converted / Closed';

  const cutoff = new Date(Date.now() - thresholdHours * 3600000);
  const stalledLeads = await Lead.find({
    isDeleted: false,
    currentStage: { $ne: terminalStage },
    stageEnteredAt: { $lte: cutoff },
  });

  const dateTag = new Date().toISOString().split('T')[0];

  for (const lead of stalledLeads) {
    await notificationService.createNotificationIfNew({
      recipient: lead.assignedTo || null,
      type: 'STALLED_LEAD',
      title: `Stalled Lead: ${lead.leadName}`,
      message: `Lead has remained in stage '${lead.currentStage}' for over ${thresholdHours} hours.`,
      entityType: 'Lead',
      entityId: lead._id,
      dedupeKey: `STALLED_LEAD:${lead._id}:${lead.currentStage}:${dateTag}`,
    });
  }
}

module.exports = { runStalledLeadCheck };
