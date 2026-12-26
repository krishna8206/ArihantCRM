const Lead = require('../models/Lead.model');
const LeadActivityLog = require('../models/LeadActivityLog.model');
const FollowUp = require('../models/FollowUp.model');
const Customer = require('../models/Customer.model');
const Order = require('../models/Order.model');
const SystemConfig = require('../models/SystemConfig.model');
const { generateOrderNumber } = require('./order.service');
const ApiError = require('../utils/ApiError');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const { diffInMinutes } = require('../utils/timeCalculations');
const { parseSpreadsheetBuffer, buildExcelBuffer } = require('../utils/excelHandler');
const env = require('../config/env');

async function getConfig() {
  let config = await SystemConfig.findOne({ singletonKey: 'GLOBAL' });
  if (!config) {
    config = await SystemConfig.create({ singletonKey: 'GLOBAL' });
  }
  return config;
}

function normalizeLeadItemsAndSummary(payload = {}) {
  const next = { ...payload };
  if (Array.isArray(next.items)) {
    const cleaned = next.items
      .map((item) => ({
        itemName: String(item.itemName || '').trim(),
        quantityOrSize: String(item.quantityOrSize || '').trim(),
        rate: Number(item.rate || 0) || 0,
      }))
      .filter((item) => item.itemName || item.quantityOrSize);
    next.items = cleaned;
    if (cleaned.length > 0) {
      next.productName = cleaned.map((i) => i.itemName).filter(Boolean).join(', ');
      next.quantity = cleaned.map((i) => i.quantityOrSize).filter(Boolean).join(', ');
    }
  }
  return next;
}

async function syncCustomerFromLead(lead, actorId = null) {
  if (!lead || lead.isDeleted) return null;

  const orConditions = [{ linkedLead: lead._id }];
  if (lead.mobileNumber && lead.mobileNumber.trim()) {
    orConditions.push({ mobileNumber: lead.mobileNumber.trim() });
  }
  const existing = await Customer.findOne({ $or: orConditions });

  const customerFields = {
    customerName: lead.leadName || lead.companyName || 'Unnamed Customer',
    companyName: lead.companyName || '',
    contactPerson: lead.contactPerson || '',
    mobileNumber: lead.mobileNumber || '',
    email: lead.email || '',
    address: lead.businessAddress || '',
    remarks: lead.internalRemarks || '',
    linkedLead: lead._id,
    isActive: true,
  };

  if (existing) {
    Object.assign(existing, customerFields);
    await existing.save();
    return existing;
  }

  return Customer.create({
    ...customerFields,
    createdBy: actorId || lead.createdBy || null,
  });
}

async function createLead(payload, actorId) {
  const config = await getConfig();
  const normalized = normalizeLeadItemsAndSummary(payload);
  const resolvedLeadName =
    String(normalized.leadName || '').trim() || String(normalized.companyName || '').trim();

  if (!resolvedLeadName) {
    throw new ApiError(400, 'Either Lead Name or Company Name is required.');
  }

  const category = normalized.category || config.leadCategories[0];
  const currentStage = normalized.currentStage || config.leadStages[0];

  if (!config.leadCategories.includes(category)) {
    throw new ApiError(400, `Invalid lead category '${category}'.`);
  }
  if (!config.leadStages.includes(currentStage)) {
    throw new ApiError(400, `Invalid lead stage '${currentStage}'.`);
  }

  const now = new Date();
  const lead = await Lead.create({
    ...normalized,
    leadName: resolvedLeadName,
    category,
    currentStage,
    leadCreationDate: normalized.leadCreationDate || now,
    stageEnteredAt: now,
    createdBy: actorId,
  });

  await LeadActivityLog.create({
    lead: lead._id,
    activityType: 'CREATED',
    toStage: currentStage,
    remarks: 'Lead enquiry recorded',
    performedBy: actorId,
  });

  if (lead.followUpDate) {
    await FollowUp.create({
      lead: lead._id,
      scheduledDate: lead.followUpDate,
      nextRequirement: lead.requirementDetails || 'Initial follow-up',
      remarks: lead.internalRemarks || '',
      assignedTo: lead.assignedTo || actorId,
      createdBy: actorId,
    });
  }

  await syncCustomerFromLead(lead, actorId);

  return lead;
}

function buildLeadFilter(query = {}) {
  const filter = { isDeleted: false };

  if (query.search) {
    filter.$or = [
      { leadName: { $regex: query.search, $options: 'i' } },
      { companyName: { $regex: query.search, $options: 'i' } },
      { contactPerson: { $regex: query.search, $options: 'i' } },
      { mobileNumber: { $regex: query.search, $options: 'i' } },
      { email: { $regex: query.search, $options: 'i' } },
      { productName: { $regex: query.search, $options: 'i' } },
    ];
  }
  if (query.category) filter.category = query.category;
  if (query.stage) filter.currentStage = query.stage;
  if (query.leadSource) filter.leadSource = query.leadSource;
  if (query.isProspect === 'true' || query.isProspect === true) filter.isProspect = true;
  if (query.isProspect === 'false' || query.isProspect === false) filter.isProspect = { $ne: true };
  if (query.assignedTo) filter.assignedTo = query.assignedTo;
  if (query.startDate || query.endDate) {
    filter.leadCreationDate = {};
    if (query.startDate) filter.leadCreationDate.$gte = new Date(query.startDate);
    if (query.endDate) filter.leadCreationDate.$lte = new Date(query.endDate);
  }

  return filter;
}

async function listLeads(query) {
  const { page, limit, skip, sort } = parsePagination(query, { sortBy: 'leadCreationDate' });
  const filter = buildLeadFilter(query);

  const [leads, total] = await Promise.all([
    Lead.find(filter)
      .populate('assignedTo', 'name email')
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Lead.countDocuments(filter),
  ]);

  return { leads, meta: buildPaginationMeta(total, page, limit) };
}

async function getLeadById(leadId) {
  const lead = await Lead.findOne({ _id: leadId, isDeleted: false }).populate(
    'assignedTo createdBy',
    'name email'
  );
  if (!lead) throw new ApiError(404, 'Lead not found.');

  const [history, followUps] = await Promise.all([
    LeadActivityLog.find({ lead: lead._id })
      .populate('performedBy', 'name email')
      .sort({ createdAt: -1 }),
    FollowUp.find({ lead: lead._id })
      .populate('assignedTo', 'name email')
      .sort({ scheduledDate: 1 }),
  ]);

  return {
    lead,
    timeInCurrentStageMinutes: diffInMinutes(lead.stageEnteredAt),
    totalAgeMinutes: diffInMinutes(lead.leadCreationDate),
    history,
    followUps,
  };
}

async function updateLead(leadId, payload, actorId) {
  const lead = await Lead.findOne({ _id: leadId, isDeleted: false });
  if (!lead) throw new ApiError(404, 'Lead not found.');

  const config = await getConfig();
  if (payload.category && !config.leadCategories.includes(payload.category)) {
    throw new ApiError(400, `Invalid lead category '${payload.category}'.`);
  }

  const normalized = normalizeLeadItemsAndSummary(payload);
  const previousCategory = lead.category;
  Object.assign(lead, normalized);
  if (!String(lead.leadName || '').trim() && String(lead.companyName || '').trim()) {
    lead.leadName = lead.companyName.trim();
  }
  await lead.save();
  await syncCustomerFromLead(lead, actorId);

  if (payload.category && payload.category !== previousCategory) {
    await LeadActivityLog.create({
      lead: lead._id,
      activityType: 'CATEGORY_CHANGED',
      remarks: `Category changed from '${previousCategory}' to '${payload.category}'`,
      performedBy: actorId,
    });
  } else {
    await LeadActivityLog.create({
      lead: lead._id,
      activityType: 'UPDATED',
      remarks: `Updated fields: ${Object.keys(payload).join(', ')}`,
      performedBy: actorId,
    });
  }

  return lead;
}

async function transitionStage(leadId, { stage, remarks }, actorId) {
  const lead = await Lead.findOne({ _id: leadId, isDeleted: false });
  if (!lead) throw new ApiError(404, 'Lead not found.');

  const config = await getConfig();
  if (!config.leadStages.includes(stage)) {
    throw new ApiError(400, `Invalid lead stage '${stage}'.`);
  }

  const now = new Date();
  const previousStage = lead.currentStage;
  const durationMinutes = diffInMinutes(lead.stageEnteredAt, now);

  if (!lead.firstResponseAt && stage !== config.leadStages[0]) {
    lead.firstResponseAt = now;
    lead.responseTimeMinutes = diffInMinutes(lead.leadCreationDate, now);
  }

  if (stage.toLowerCase().includes('quotation preparation') && !lead.quotationPreparedAt) {
    lead.quotationPreparedAt = now;
  }
  if (stage.toLowerCase().includes('quotation sent') && !lead.quotationSentAt) {
    lead.quotationSentAt = now;
    if (lead.quotationPreparedAt) {
      lead.quotationTurnaroundMinutes = diffInMinutes(lead.quotationPreparedAt, now);
    }
  }
  if (stage.toLowerCase().includes('converted') && !lead.convertedAt) {
    lead.convertedAt = now;
    lead.conversionTimeMinutes = diffInMinutes(lead.leadCreationDate, now);
    if (config.leadCategories.includes('Converted Lead')) {
      lead.category = 'Converted Lead';
    }
  }

  lead.currentStage = stage;
  lead.stageEnteredAt = now;
  await lead.save();

  await LeadActivityLog.create({
    lead: lead._id,
    activityType: 'STAGE_CHANGED',
    fromStage: previousStage,
    toStage: stage,
    durationInPreviousStageMinutes: durationMinutes,
    remarks: remarks || `Moved from '${previousStage}' to '${stage}'`,
    performedBy: actorId,
  });

  const stageLower = stage.toLowerCase();
  if (stageLower.includes('order confirmation') || stageLower.includes('converted')) {
    const existingOrder = await Order.findOne({ linkedLead: lead._id, isDeleted: false });
    if (!existingOrder) {
      const parsedQtyMatch = String(lead.quantity || '').match(/[\d.]+/);
      const parsedQty = parsedQtyMatch ? Math.max(1, Number(parsedQtyMatch[0])) : 1;
      const itemsList = Array.isArray(lead.items) ? lead.items : [];
      const totalFromItems = itemsList.reduce((sum, item) => {
        const itemQtyMatch = String(item.quantityOrSize || '').match(/[\d.]+/);
        const itemQty = itemQtyMatch ? Number(itemQtyMatch[0]) : 1;
        return sum + (Number(item.rate || 0) * itemQty);
      }, 0);
      const firstRate = itemsList.length > 0 ? Number(itemsList[0].rate || 0) : 0;

      const mappedOrderItems = itemsList.map((item, idx) => {
        const itemQtyMatch = String(item.quantityOrSize || '').match(/[\d.]+/);
        const itemQty = itemQtyMatch ? Number(itemQtyMatch[0]) : 1;
        return {
          serialNumber: idx + 1,
          itemName: item.itemName || '',
          quantity: itemQty,
          uom: 'Nos',
          rate: Number(item.rate || 0),
          stage: 'Pending',
        };
      });

      const orderNumber = await generateOrderNumber();
      await Order.create({
        orderNumber,
        customerName: lead.companyName || lead.leadName || 'Unnamed Customer',
        companyDetails: lead.companyName || '',
        contactInformation: {
          mobileNumber: lead.mobileNumber || '',
          email: lead.email || '',
          address: lead.businessAddress || '',
        },
        productOrServiceDetails:
          lead.productName ||
          itemsList.map((i) => i.itemName).filter(Boolean).join(', ') ||
          lead.requirementDetails ||
          'Order from Lead',
        quantity: parsedQty,
        items: mappedOrderItems,
        pricingInformation: {
          unitPrice: firstRate,
          totalAmount: Number(totalFromItems.toFixed(2)),
          currency: 'INR',
        },
        orderDescription: lead.enquiryDescription || lead.requirementDetails || '',
        currentStatus: config.orderStatuses[0] || 'New Order',
        internalRemarks: lead.internalRemarks || `Auto-created from Lead stage '${stage}'`,
        linkedLead: lead._id,
        createdBy: actorId,
      });

      await LeadActivityLog.create({
        lead: lead._id,
        activityType: 'ORDER_CREATED',
        remarks: `Auto-created Order ${orderNumber} on stage '${stage}'`,
        performedBy: actorId,
      });
    }
  }

  return lead;
}

async function deleteLead(leadId) {
  const lead = await Lead.findOneAndUpdate(
    { _id: leadId, isDeleted: false },
    { isDeleted: true },
    { new: true }
  );
  if (!lead) throw new ApiError(404, 'Lead not found.');

  const otherActiveLead = await Lead.findOne({
    isDeleted: false,
    mobileNumber: lead.mobileNumber,
  });

  if (otherActiveLead) {
    await syncCustomerFromLead(otherActiveLead);
  } else {
    await Customer.updateMany({ linkedLead: lead._id }, { $set: { isActive: false } });
  }
  return lead;
}

async function getPipelineSummary() {
  const config = await getConfig();
  const thresholdMs = (config.stalledLeadThresholdHours || env.cron.stalledLeadHours) * 3600000;
  const stalledCutoff = new Date(Date.now() - thresholdMs);
  const terminalStage = config.leadStages[config.leadStages.length - 1];

  const [stageStats, stalledLeads] = await Promise.all([
    Lead.aggregate([
      { $match: { isDeleted: false } },
      {
        $group: {
          _id: '$currentStage',
          count: { $sum: 1 },
          avgStageEnteredAt: { $avg: { $toLong: '$stageEnteredAt' } },
        },
      },
    ]),
    Lead.find({
      isDeleted: false,
      currentStage: { $ne: terminalStage },
      stageEnteredAt: { $lte: stalledCutoff },
    })
      .select('leadName companyName currentStage stageEnteredAt category followUpDate')
      .sort({ stageEnteredAt: 1 })
      .limit(100),
  ]);

  const nowMs = Date.now();
  const stageBreakdown = config.leadStages.map((stageName) => {
    const found = stageStats.find((s) => s._id === stageName);
    return {
      stage: stageName,
      count: found ? found.count : 0,
      avgPendingHours: found
        ? Number(((nowMs - found.avgStageEnteredAt) / 3600000).toFixed(2))
        : 0,
    };
  });

  return {
    stageBreakdown,
    stalledThresholdHours: config.stalledLeadThresholdHours || env.cron.stalledLeadHours,
    stalledCount: stalledLeads.length,
    stalledLeads,
  };
}

async function bulkAssignCategory({ leadIds, category }, actorId) {
  const config = await getConfig();
  if (!config.leadCategories.includes(category)) {
    throw new ApiError(400, `Invalid lead category '${category}'.`);
  }

  const result = await Lead.updateMany(
    { _id: { $in: leadIds }, isDeleted: false },
    { $set: { category } }
  );

  await LeadActivityLog.insertMany(
    leadIds.map((id) => ({
      lead: id,
      activityType: 'CATEGORY_CHANGED',
      remarks: `Bulk category assigned: '${category}'`,
      performedBy: actorId,
    }))
  );

  return { matchedCount: result.matchedCount, modifiedCount: result.modifiedCount };
}

async function bulkImportLeads(fileBuffer, originalName, actorId) {
  const rows = await parseSpreadsheetBuffer(fileBuffer, originalName);
  if (!rows.length) {
    throw new ApiError(400, 'Uploaded spreadsheet contains no valid data rows.');
  }

  const config = await getConfig();
  const imported = [];
  const errors = [];

  for (const { rowNumber, data } of rows) {
    const leadName = String(data.lead_name || data.leadname || data.name || '').trim();
    const mobileNumber = String(data.mobile_number || data.mobile || data.phone || '').trim();

    if (!leadName || !mobileNumber) {
      errors.push({ rowNumber, message: 'lead_name and mobile_number are required.' });
      continue;
    }

    const category = config.leadCategories.includes(data.category)
      ? data.category
      : config.leadCategories[0];
    const currentStage = config.leadStages.includes(data.current_stage || data.stage)
      ? data.current_stage || data.stage
      : config.leadStages[0];

    const lead = await Lead.create({
      leadName,
      companyName: String(data.company_name || data.company || '').trim(),
      contactPerson: String(data.contact_person || '').trim(),
      mobileNumber,
      email: String(data.email || '').trim().toLowerCase(),
      businessAddress: String(data.business_address || data.address || '').trim(),
      leadSource: String(data.lead_source || data.source || 'Bulk Import').trim(),
      productName: String(data.product_name || data.product || '').trim(),
      quantity: String(data.quantity || data.qty || '').trim(),
      requirementDetails: String(data.requirement_details || data.requirement || '').trim(),
      enquiryDescription: String(data.enquiry_description || '').trim(),
      category,
      currentStage,
      internalRemarks: String(data.internal_remarks || data.remarks || '').trim(),
      createdBy: actorId,
    });

    await syncCustomerFromLead(lead, actorId);
    imported.push(lead._id);
  }

  return {
    totalRows: rows.length,
    importedCount: imported.length,
    failedCount: errors.length,
    errors,
  };
}

async function exportLeadsExcel(query) {
  const filter = buildLeadFilter(query);
  const leads = await Lead.find(filter).sort({ leadCreationDate: -1 }).lean();

  return buildExcelBuffer({
    sheetName: 'Leads',
    columns: [
      { header: 'Lead Name', key: 'leadName', width: 24 },
      { header: 'Company Name', key: 'companyName', width: 24 },
      { header: 'Contact Person', key: 'contactPerson', width: 20 },
      { header: 'Mobile Number', key: 'mobileNumber', width: 16 },
      { header: 'Email', key: 'email', width: 26 },
      { header: 'Source', key: 'leadSource', width: 16 },
      { header: 'Category', key: 'category', width: 16 },
      { header: 'Current Stage', key: 'currentStage', width: 24 },
      { header: 'Follow-Up Date', key: 'followUpDate', width: 16 },
      { header: 'Created At', key: 'leadCreationDate', width: 18 },
      { header: 'Remarks', key: 'internalRemarks', width: 30 },
    ],
    rows: leads.map((l) => ({
      ...l,
      followUpDate: l.followUpDate ? new Date(l.followUpDate).toISOString().split('T')[0] : '',
      leadCreationDate: l.leadCreationDate
        ? new Date(l.leadCreationDate).toISOString().split('T')[0]
        : '',
    })),
  });
}

module.exports = {
  syncCustomerFromLead,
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
