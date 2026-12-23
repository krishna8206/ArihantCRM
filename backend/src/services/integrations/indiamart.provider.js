const SystemConfig = require('../../models/SystemConfig.model');
const Lead = require('../../models/Lead.model');
const { syncCustomerFromLead } = require('../lead.service');
const logger = require('../../config/logger');

const DEFAULT_INDIAMART_URL = 'https://mapi.indiamart.com/wservce/crm/crmListing/v2/';

/**
 * Pulls recent leads from IndiaMART CRM API using credentials configured in Company Settings,
 * deduplicates by externalInquiryId, creates leads, and syncs them into Customer Directory.
 */
async function syncIndiaMartLeads({ actorId = null, throwOnUnconfigured = false } = {}) {
  const cfg = await SystemConfig.findOne({ singletonKey: 'GLOBAL' });
  const im = cfg?.indiamartSettings || {};

  if (!im.apiKey) {
    const msg = 'IndiaMART API key is not configured in Company Settings.';
    if (throwOnUnconfigured) {
      throw new Error(msg);
    }
    logger.warn(msg);
    return { fetched: 0, imported: 0, skipped: 0, message: msg };
  }

  const endpoint = im.endpointUrl || DEFAULT_INDIAMART_URL;
  const separator = endpoint.includes('?') ? '&' : '?';
  const url = `${endpoint}${separator}glusr_crm_key=${encodeURIComponent(im.apiKey)}`;

  const response = await fetch(url, { method: 'GET' });
  if (!response.ok) {
    throw new Error(`IndiaMART API returned HTTP ${response.status}.`);
  }

  const payload = await response.json();
  const rows = Array.isArray(payload?.RESPONSE)
    ? payload.RESPONSE
    : Array.isArray(payload?.data)
      ? payload.data
      : [];

  let imported = 0;
  let skipped = 0;
  const defaultCategory = cfg?.leadCategories?.[0] || 'New Lead';
  const defaultStage = cfg?.leadStages?.[0] || 'Enquiry Received';

  for (const row of rows) {
    const externalInquiryId = String(row.UNIQUE_QUERY_ID || row.query_id || '').trim();
    const mobileNumber = String(row.SENDER_MOBILE || row.SENDER_MOBILE_ALT || '').trim();
    const leadName = String(row.SENDER_NAME || row.SENDER_COMPANY || 'IndiaMART Enquiry').trim();

    if (!mobileNumber) {
      skipped += 1;
      continue;
    }

    if (externalInquiryId) {
      const exists = await Lead.exists({ externalInquiryId });
      if (exists) {
        skipped += 1;
        continue;
      }
    }

    const lead = await Lead.create({
      leadName,
      companyName: String(row.SENDER_COMPANY || '').trim(),
      contactPerson: String(row.SENDER_NAME || '').trim(),
      mobileNumber,
      email: String(row.SENDER_EMAIL || '').trim().toLowerCase(),
      businessAddress: [row.SENDER_CITY, row.SENDER_STATE].filter(Boolean).join(', '),
      leadSource: 'IndiaMART',
      productName: String(row.QUERY_PRODUCT_NAME || '').trim(),
      requirementDetails: String(row.QUERY_PRODUCT_NAME || row.QUERY_MESSAGE || '').trim(),
      enquiryDescription: String(row.QUERY_MESSAGE || '').trim(),
      category: defaultCategory,
      currentStage: defaultStage,
      isProspect: false,
      externalInquiryId: externalInquiryId || undefined,
      createdBy: actorId,
    });

    await syncCustomerFromLead(lead, actorId);
    imported += 1;
  }

  cfg.indiamartSettings.lastSyncedAt = new Date();
  cfg.indiamartSettings.lastSyncCount = imported;
  await cfg.save();

  return {
    fetched: rows.length,
    imported,
    skipped,
    lastSyncedAt: cfg.indiamartSettings.lastSyncedAt,
  };
}

module.exports = { syncIndiaMartLeads };
