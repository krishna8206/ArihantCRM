const FollowUp = require('../models/FollowUp.model');
const notificationService = require('../services/notification.service');
const env = require('../config/env');

async function runFollowUpReminderCheck() {
  const now = new Date();
  const lookahead = new Date(now.getTime() + env.cron.followUpLookaheadHours * 3600000);

  const [upcoming, overdue] = await Promise.all([
    FollowUp.find({
      status: 'Pending',
      scheduledDate: { $gte: now, $lte: lookahead },
    }).populate('lead', 'leadName companyName'),
    FollowUp.find({
      status: 'Pending',
      scheduledDate: { $lt: now },
    }).populate('lead', 'leadName companyName'),
  ]);

  const dateTag = now.toISOString().split('T')[0];

  for (const item of upcoming) {
    if (!item.lead) continue;
    await notificationService.createNotificationIfNew({
      recipient: item.assignedTo || null,
      type: 'UPCOMING_FOLLOWUP',
      title: `Upcoming Follow-up: ${item.lead.leadName}`,
      message: `Scheduled for ${new Date(item.scheduledDate).toISOString().split('T')[0]} (${item.nextRequirement || 'Follow-up'})`,
      entityType: 'FollowUp',
      entityId: item._id,
      dedupeKey: `UPCOMING_FOLLOWUP:${item._id}:${dateTag}`,
    });
  }

  for (const item of overdue) {
    if (!item.lead) continue;
    await notificationService.createNotificationIfNew({
      recipient: item.assignedTo || null,
      type: 'OVERDUE_FOLLOWUP',
      title: `Overdue Follow-up: ${item.lead.leadName}`,
      message: `Was due on ${new Date(item.scheduledDate).toISOString().split('T')[0]}. Immediate attention required.`,
      entityType: 'FollowUp',
      entityId: item._id,
      dedupeKey: `OVERDUE_FOLLOWUP:${item._id}:${dateTag}`,
    });
  }
}

module.exports = { runFollowUpReminderCheck };
