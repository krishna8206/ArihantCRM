const FollowUp = require('../models/FollowUp.model');
const Lead = require('../models/Lead.model');
const LeadActivityLog = require('../models/LeadActivityLog.model');
const ApiError = require('../utils/ApiError');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');

async function createFollowUp(payload, actorId) {
  const lead = await Lead.findOne({ _id: payload.leadId, isDeleted: false });
  if (!lead) throw new ApiError(404, 'Lead not found.');

  const followUp = await FollowUp.create({
    lead: lead._id,
    scheduledDate: payload.scheduledDate,
    nextRequirement: payload.nextRequirement || '',
    remarks: payload.remarks || '',
    assignedTo: payload.assignedTo || lead.assignedTo || actorId,
    createdBy: actorId,
  });

  lead.followUpDate = payload.scheduledDate;
  await lead.save();

  await LeadActivityLog.create({
    lead: lead._id,
    activityType: 'FOLLOW_UP_ADDED',
    remarks: `Follow-up scheduled for ${new Date(payload.scheduledDate).toISOString().split('T')[0]}`,
    performedBy: actorId,
  });

  return followUp;
}

async function listFollowUps(query = {}) {
  const { page, limit, skip } = parsePagination(query, { sortBy: 'scheduledDate', sortOrder: 'asc' });
  const filter = {};
  const now = new Date();
  const startOfToday = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));

  if (query.leadId) filter.lead = query.leadId;
  if (query.status) filter.status = query.status;
  if (query.bucket === 'overdue') {
    filter.status = 'Pending';
    filter.scheduledDate = { $lt: startOfToday };
  } else if (query.bucket === 'upcoming') {
    filter.status = 'Pending';
    filter.scheduledDate = { $gte: startOfToday };
  }

  const [followUps, total] = await Promise.all([
    FollowUp.find(filter)
      .populate('lead', 'leadName companyName mobileNumber category currentStage')
      .populate('assignedTo', 'name email')
      .sort({ scheduledDate: 1 })
      .skip(skip)
      .limit(limit),
    FollowUp.countDocuments(filter),
  ]);

  return { followUps, meta: buildPaginationMeta(total, page, limit) };
}

async function updateFollowUp(followUpId, payload) {
  const followUp = await FollowUp.findById(followUpId);
  if (!followUp) throw new ApiError(404, 'Follow-up record not found.');

  Object.assign(followUp, payload);
  if (payload.status === 'Completed' && !followUp.completedAt) {
    followUp.completedAt = new Date();
  }
  await followUp.save();

  return followUp;
}

module.exports = {
  createFollowUp,
  listFollowUps,
  updateFollowUp,
};
