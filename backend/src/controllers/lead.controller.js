const leadService = require('../services/lead.service');
const ApiResponse = require('../utils/ApiResponse');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { MODULES } = require('../config/constants');
const { logActivity } = require('../utils/auditLogger');

const createLead = asyncHandler(async (req, res) => {
  const lead = await leadService.createLead(req.body, req.user._id);
  await logActivity({
    actor: req.user._id,
    module: MODULES.LEADS,
    action: 'LEAD_CREATED',
    entityId: lead._id,
    details: { leadName: lead.leadName, companyName: lead.companyName, mobile: lead.mobile },
    ipAddress: req.ip,
  });
  return ApiResponse.send(res, 201, lead, 'Lead created successfully');
});

const listLeads = asyncHandler(async (req, res) => {
  const { leads, meta } = await leadService.listLeads(req.query);
  return ApiResponse.send(res, 200, leads, 'Leads retrieved', meta);
});

const getLeadById = asyncHandler(async (req, res) => {
  const result = await leadService.getLeadById(req.params.id);
  return ApiResponse.send(res, 200, result, 'Lead details retrieved');
});

const updateLead = asyncHandler(async (req, res) => {
  const lead = await leadService.updateLead(req.params.id, req.body, req.user._id);
  await logActivity({
    actor: req.user._id,
    module: MODULES.LEADS,
    action: 'LEAD_UPDATED',
    entityId: lead._id,
    details: { leadName: lead.leadName, companyName: lead.companyName },
    ipAddress: req.ip,
  });
  return ApiResponse.send(res, 200, lead, 'Lead updated successfully');
});

const transitionStage = asyncHandler(async (req, res) => {
  const lead = await leadService.transitionStage(req.params.id, req.body, req.user._id);
  await logActivity({
    actor: req.user._id,
    module: MODULES.LEADS,
    action: 'LEAD_STAGE_CHANGED',
    entityId: lead._id,
    details: { leadName: lead.leadName, stage: lead.currentStage },
    ipAddress: req.ip,
  });
  return ApiResponse.send(res, 200, lead, 'Lead stage updated successfully');
});

const deleteLead = asyncHandler(async (req, res) => {
  await leadService.deleteLead(req.params.id);
  await logActivity({
    actor: req.user._id,
    module: MODULES.LEADS,
    action: 'LEAD_DELETED',
    entityId: req.params.id,
    ipAddress: req.ip,
  });
  return ApiResponse.send(res, 200, null, 'Lead deleted successfully');
});

const getPipelineSummary = asyncHandler(async (_req, res) => {
  const summary = await leadService.getPipelineSummary();
  return ApiResponse.send(res, 200, summary, 'Lead pipeline summary retrieved');
});

const bulkAssignCategory = asyncHandler(async (req, res) => {
  const result = await leadService.bulkAssignCategory(req.body, req.user._id);
  await logActivity({
    actor: req.user._id,
    module: MODULES.LEADS,
    action: 'LEADS_BULK_CATEGORY_UPDATED',
    details: { count: req.body.leadIds?.length || 0, category: req.body.category },
    ipAddress: req.ip,
  });
  return ApiResponse.send(res, 200, result, 'Bulk category assignment completed');
});

const bulkImportLeads = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'Please upload an Excel (.xlsx/.xls) or CSV file.');
  }
  const result = await leadService.bulkImportLeads(req.file.buffer, req.file.originalname, req.user._id);
  await logActivity({
    actor: req.user._id,
    module: MODULES.LEADS,
    action: 'LEADS_BULK_IMPORTED',
    details: { fileName: req.file.originalname, imported: result?.importedCount ?? result?.createdCount ?? 0 },
    ipAddress: req.ip,
  });
  return ApiResponse.send(res, 201, result, 'Bulk lead import processed');
});

const exportLeadsExcel = asyncHandler(async (req, res) => {
  const buffer = await leadService.exportLeadsExcel(req.query);
  await logActivity({
    actor: req.user._id,
    module: MODULES.LEADS,
    action: 'LEADS_EXPORTED',
    details: { format: 'excel' },
    ipAddress: req.ip,
  });
  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  res.setHeader('Content-Disposition', 'attachment; filename="arihant-leads.xlsx"');
  return res.status(200).send(Buffer.from(buffer));
});

module.exports = {
  createLead,
  listLeads,
  getLeadById,
  updateLead,
  transitionStage,
  deleteLead,
  getPipelineSummary,
  bulkAssignCategory,
  bulkImportLeads,
  exportLeadsExcel,
};
