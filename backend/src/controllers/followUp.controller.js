const followUpService = require('../services/followUp.service');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { MODULES } = require('../config/constants');
const { logActivity } = require('../utils/auditLogger');

const createFollowUp = asyncHandler(async (req, res) => {
  const followUp = await followUpService.createFollowUp(req.body, req.user._id);
  await logActivity({
    actor: req.user._id,
    module: MODULES.LEADS,
    action: 'FOLLOWUP_SCHEDULED',
    entityId: followUp._id,
    details: { leadId: followUp.lead, followUpDate: followUp.followUpDate, remarks: followUp.remarks },
    ipAddress: req.ip,
  });
  return ApiResponse.send(res, 201, followUp, 'Follow-up scheduled');
});

const listFollowUps = asyncHandler(async (req, res) => {
  const { followUps, meta } = await followUpService.listFollowUps(req.query);
  return ApiResponse.send(res, 200, followUps, 'Follow-ups retrieved', meta);
});

const updateFollowUp = asyncHandler(async (req, res) => {
  const followUp = await followUpService.updateFollowUp(req.params.id, req.body);
  await logActivity({
    actor: req.user._id,
    module: MODULES.LEADS,
    action: followUp.status === 'Completed' ? 'FOLLOWUP_COMPLETED' : 'FOLLOWUP_UPDATED',
    entityId: followUp._id,
    details: { status: followUp.status, followUpDate: followUp.followUpDate },
    ipAddress: req.ip,
  });
  return ApiResponse.send(res, 200, followUp, 'Follow-up updated');
});

module.exports = {
  createFollowUp,
  listFollowUps,
  updateFollowUp,
};
