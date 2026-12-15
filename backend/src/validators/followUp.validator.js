const Joi = require('joi');

const createFollowUpSchema = Joi.object({
  leadId: Joi.string().hex().length(24).required(),
  scheduledDate: Joi.date().required(),
  nextRequirement: Joi.string().trim().max(1000).allow(''),
  remarks: Joi.string().trim().max(1000).allow(''),
  assignedTo: Joi.string().hex().length(24).allow(null).optional(),
});

const updateFollowUpSchema = Joi.object({
  scheduledDate: Joi.date(),
  nextRequirement: Joi.string().trim().max(1000).allow(''),
  remarks: Joi.string().trim().max(1000).allow(''),
  status: Joi.string().valid('Pending', 'Completed', 'Cancelled'),
  completionRemarks: Joi.string().trim().max(1000).allow(''),
}).min(1);

module.exports = {
  createFollowUpSchema,
  updateFollowUpSchema,
};
