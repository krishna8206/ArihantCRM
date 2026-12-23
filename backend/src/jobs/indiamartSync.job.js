const SystemConfig = require('../models/SystemConfig.model');
const { syncIndiaMartLeads } = require('../services/integrations/indiamart.provider');
const logger = require('../config/logger');

async function runIndiaMartSync() {
  const cfg = await SystemConfig.findOne({ singletonKey: 'GLOBAL' }).lean();
  if (!cfg?.indiamartSettings?.enabled || !cfg?.indiamartSettings?.apiKey) {
    return;
  }
  const result = await syncIndiaMartLeads({ throwOnUnconfigured: false });
  logger.info(`IndiaMART sync complete: fetched=${result.fetched}, imported=${result.imported}`);
}

module.exports = { runIndiaMartSync };
