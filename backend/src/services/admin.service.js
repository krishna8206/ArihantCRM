const User = require('../models/User.model');
const Role = require('../models/Role.model');
const SystemConfig = require('../models/SystemConfig.model');
const AuditLog = require('../models/AuditLog.model');
const { sendEmailMessage } = require('./integrations/email.provider');
const { syncIndiaMartLeads } = require('./integrations/indiamart.provider');
const ApiError = require('../utils/ApiError');
const { MODULES } = require('../config/constants');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');

async function listUsers(query) {
  const { page, limit, skip, sort } = parsePagination(query);
  const filter = {};

  if (query.search) {
    filter.$or = [
      { name: { $regex: query.search, $options: 'i' } },
      { email: { $regex: query.search, $options: 'i' } },
      { mobile: { $regex: query.search, $options: 'i' } },
    ];
  }
  if (query.isActive !== undefined) {
    filter.isActive = query.isActive === 'true' || query.isActive === true;
  }
  if (query.roleId) {
    filter.role = query.roleId;
  }

  const [users, total] = await Promise.all([
    User.find(filter).populate('role', 'name description').sort(sort).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);

  return { users, meta: buildPaginationMeta(total, page, limit) };
}

async function createUser(payload, actorId) {
  const role = await Role.findById(payload.roleId);
  if (!role) throw new ApiError(404, 'Assigned role not found.');

  const existing = await User.findOne({ email: payload.email.toLowerCase() });
  if (existing) throw new ApiError(409, 'A user with this email already exists.');

  const user = await User.create({
    name: payload.name,
    email: payload.email.toLowerCase(),
    mobile: payload.mobile || '',
    password: payload.password,
    role: role._id,
    isActive: payload.isActive !== undefined ? payload.isActive : true,
    customPermissions: payload.customPermissions,
    createdBy: actorId,
  });

  await AuditLog.create({
    actor: actorId,
    module: MODULES.ADMIN,
    action: 'USER_CREATED',
    entityId: user._id,
    details: { email: user.email, role: role.name },
  });

  return User.findById(user._id).populate('role', 'name description');
}

async function updateUser(userId, payload, actorId) {
  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, 'User not found.');

  if (payload.roleId) {
    const role = await Role.findById(payload.roleId);
    if (!role) throw new ApiError(404, 'Assigned role not found.');
    user.role = role._id;
  }
  if (payload.name !== undefined) user.name = payload.name;
  if (payload.mobile !== undefined) user.mobile = payload.mobile;
  if (payload.isActive !== undefined) user.isActive = payload.isActive;
  if (payload.password !== undefined) user.password = payload.password;
  if (payload.customPermissions !== undefined) {
    user.customPermissions = payload.customPermissions === null ? undefined : payload.customPermissions;
  }

  await user.save();

  await AuditLog.create({
    actor: actorId,
    module: MODULES.ADMIN,
    action: 'USER_UPDATED',
    entityId: user._id,
    details: { updatedFields: Object.keys(payload).filter((k) => k !== 'password') },
  });

  return User.findById(user._id).populate('role', 'name description');
}

async function listRoles() {
  return Role.find().sort({ isSystemRole: -1, name: 1 });
}

async function createRole(payload, actorId) {
  const existing = await Role.findOne({ name: payload.name });
  if (existing) throw new ApiError(409, 'Role with this name already exists.');

  const role = await Role.create({
    name: payload.name,
    description: payload.description || '',
    permissions: payload.permissions,
    isSystemRole: false,
  });

  await AuditLog.create({
    actor: actorId,
    module: MODULES.ADMIN,
    action: 'ROLE_CREATED',
    entityId: role._id,
    details: { name: role.name },
  });

  return role;
}

async function updateRole(roleId, payload, actorId) {
  const role = await Role.findById(roleId);
  if (!role) throw new ApiError(404, 'Role not found.');

  if (payload.name && payload.name !== role.name && role.isSystemRole) {
    throw new ApiError(400, 'System role names cannot be renamed.');
  }

  if (payload.name !== undefined) role.name = payload.name;
  if (payload.description !== undefined) role.description = payload.description;
  if (payload.isActive !== undefined) role.isActive = payload.isActive;
  if (payload.permissions !== undefined) {
    role.permissions = { ...role.permissions.toObject(), ...payload.permissions };
  }

  await role.save();

  await AuditLog.create({
    actor: actorId,
    module: MODULES.ADMIN,
    action: 'ROLE_UPDATED',
    entityId: role._id,
    details: { name: role.name },
  });

  return role;
}

function sanitizeSystemConfig(configDoc) {
  const obj = typeof configDoc.toObject === 'function' ? configDoc.toObject() : { ...configDoc };
  const email = obj.emailSettings || {};
  obj.emailSettings = {
    smtpHost: email.smtpHost || '',
    smtpPort: email.smtpPort || 587,
    smtpSecure: Boolean(email.smtpSecure),
    smtpUser: email.smtpUser || '',
    smtpPass: '',
    hasSmtpPassword: Boolean(email.smtpPass),
    fromName: email.fromName || '',
    fromAddress: email.fromAddress || '',
  };
  const im = obj.indiamartSettings || {};
  obj.indiamartSettings = {
    enabled: Boolean(im.enabled),
    endpointUrl: im.endpointUrl || 'https://mapi.indiamart.com/wservce/crm/crmListing/v2/',
    apiKey: '',
    hasApiKey: Boolean(im.apiKey),
    lastSyncedAt: im.lastSyncedAt || null,
    lastSyncCount: im.lastSyncCount || 0,
  };
  return obj;
}

async function getSystemConfig() {
  let config = await SystemConfig.findOne({ singletonKey: 'GLOBAL' });
  if (!config) {
    config = await SystemConfig.create({ singletonKey: 'GLOBAL' });
  }
  return sanitizeSystemConfig(config);
}

async function updateSystemConfig(payload, actorId) {
  let config = await SystemConfig.findOne({ singletonKey: 'GLOBAL' });
  if (!config) {
    config = await SystemConfig.create({ singletonKey: 'GLOBAL' });
  }

  const nextPayload = { ...payload };
  if (nextPayload.emailSettings) {
    const existingEmail = config.emailSettings || {};
    const incomingEmail = nextPayload.emailSettings;
    nextPayload.emailSettings = {
      smtpHost: incomingEmail.smtpHost ?? existingEmail.smtpHost ?? '',
      smtpPort: incomingEmail.smtpPort ?? existingEmail.smtpPort ?? 587,
      smtpSecure:
        incomingEmail.smtpSecure !== undefined
          ? Boolean(incomingEmail.smtpSecure)
          : Boolean(existingEmail.smtpSecure),
      smtpUser: incomingEmail.smtpUser ?? existingEmail.smtpUser ?? '',
      smtpPass:
        incomingEmail.smtpPass && incomingEmail.smtpPass.trim()
          ? incomingEmail.smtpPass
          : existingEmail.smtpPass || '',
      fromName: incomingEmail.fromName ?? existingEmail.fromName ?? '',
      fromAddress: incomingEmail.fromAddress ?? existingEmail.fromAddress ?? '',
    };
  }
  if (nextPayload.indiamartSettings) {
    const existingIm = config.indiamartSettings || {};
    const incomingIm = nextPayload.indiamartSettings;
    nextPayload.indiamartSettings = {
      enabled:
        incomingIm.enabled !== undefined
          ? Boolean(incomingIm.enabled)
          : Boolean(existingIm.enabled),
      endpointUrl:
        incomingIm.endpointUrl ??
        existingIm.endpointUrl ??
        'https://mapi.indiamart.com/wservce/crm/crmListing/v2/',
      apiKey:
        incomingIm.apiKey && incomingIm.apiKey.trim()
          ? incomingIm.apiKey.trim()
          : existingIm.apiKey || '',
      lastSyncedAt: existingIm.lastSyncedAt || null,
      lastSyncCount: existingIm.lastSyncCount || 0,
    };
  }

  if (nextPayload.dailyReportSettings) {
    const existingDaily = config.dailyReportSettings || {};
    const incomingDaily = nextPayload.dailyReportSettings;
    nextPayload.dailyReportSettings = {
      enabled:
        incomingDaily.enabled !== undefined
          ? Boolean(incomingDaily.enabled)
          : Boolean(existingDaily.enabled),
      recipients: Array.isArray(incomingDaily.recipients)
        ? incomingDaily.recipients
        : existingDaily.recipients || [],
      lastSentAt: existingDaily.lastSentAt || null,
    };
  }

  Object.assign(config, nextPayload, { updatedBy: actorId });
  await config.save();

  await AuditLog.create({
    actor: actorId,
    module: MODULES.ADMIN,
    action: 'SYSTEM_CONFIG_UPDATED',
    entityId: config._id,
    details: { updatedFields: Object.keys(payload) },
  });

  return sanitizeSystemConfig(config);
}

async function sendTestEmail(to, actorId) {
  let result;
  try {
    result = await sendEmailMessage({
      to,
      subject: 'ArihantCRM SMTP Test Email',
      messageBody:
        'This is a test email from ArihantCRM Company Settings. Your SMTP configuration is working properly.',
      throwOnUnconfigured: true,
    });
  } catch (err) {
    throw new ApiError(400, err.message || 'SMTP connection failed. Please check credentials.');
  }

  await AuditLog.create({
    actor: actorId,
    module: MODULES.ADMIN,
    action: 'TEST_EMAIL_SENT',
    details: { to, messageId: result.providerMessageId },
  });

  return result;
}

async function triggerIndiaMartSync(actorId) {
  let result;
  try {
    result = await syncIndiaMartLeads({ actorId, throwOnUnconfigured: true });
  } catch (err) {
    throw new ApiError(400, err.message || 'IndiaMART sync failed.');
  }

  await AuditLog.create({
    actor: actorId,
    module: MODULES.ADMIN,
    action: 'INDIAMART_SYNC_TRIGGERED',
    details: { fetched: result.fetched, imported: result.imported, skipped: result.skipped },
  });

  return result;
}

async function triggerDailyReportNow(actorId) {
  const { runDailyClosingReport } = require('../jobs/dailyClosingReport.job');
  const result = await runDailyClosingReport({ force: true });

  await AuditLog.create({
    actor: actorId,
    module: MODULES.ADMIN,
    action: 'DAILY_CLOSING_REPORT_EMAILED',
    details: {
      sentCount: result.sentCount || 0,
      recipients: result.recipients || [],
      reportDate: result.reportDate,
    },
  });

  return result;
}

async function listAuditLogs(query) {
  const { page, limit, skip } = parsePagination(query, { limit: 15 });
  const filter = {};
  if (query.module) filter.module = query.module;
  if (query.actor) filter.actor = query.actor;

  if (query.startDate || query.endDate) {
    filter.createdAt = {};
    if (query.startDate) filter.createdAt.$gte = new Date(query.startDate);
    if (query.endDate) {
      const end = new Date(query.endDate);
      end.setHours(23, 59, 59, 999);
      filter.createdAt.$lte = end;
    }
  }

  if (query.search) {
    const escaped = String(query.search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = { $regex: escaped, $options: 'i' };
    filter.$or = [
      { action: regex },
      { module: regex },
      { 'details.leadName': regex },
      { 'details.companyName': regex },
      { 'details.customerName': regex },
      { 'details.vendorName': regex },
      { 'details.orderNumber': regex },
      { 'details.accountName': regex },
      { 'details.email': regex },
      { 'details.description': regex },
      { 'details.stage': regex },
      { 'details.status': regex },
    ];
  }

  const [logs, total] = await Promise.all([
    AuditLog.find(filter)
      .populate('actor', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    AuditLog.countDocuments(filter),
  ]);

  return { logs, meta: buildPaginationMeta(total, page, limit) };
}

module.exports = {
  listUsers,
  createUser,
  updateUser,
  listRoles,
  createRole,
  updateRole,
  getSystemConfig,
  updateSystemConfig,
  sendTestEmail,
  triggerIndiaMartSync,
  triggerDailyReportNow,
  listAuditLogs,
};
