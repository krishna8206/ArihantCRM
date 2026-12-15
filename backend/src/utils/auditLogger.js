const AuditLog = require('../models/AuditLog.model');
const logger = require('../config/logger');

/**
 * Persists an activity log entry permanently to MongoDB without blocking
 * the caller if an unexpected logging error occurs.
 */
async function logActivity({
  actor = null,
  module,
  action,
  entityId = null,
  details = {},
  ipAddress = '',
}) {
  try {
    await AuditLog.create({
      actor: actor || null,
      module,
      action,
      entityId: entityId || null,
      details,
      ipAddress: ipAddress || '',
    });
  } catch (err) {
    logger.warn('Failed to write audit log entry', {
      module,
      action,
      error: err.message,
    });
  }
}

module.exports = { logActivity };

