const { connectDB, disconnectDB } = require('../config/db');
const { DEFAULT_ROLES } = require('../config/roles');
const Role = require('../models/Role.model');
const User = require('../models/User.model');
const Lead = require('../models/Lead.model');
const SystemConfig = require('../models/SystemConfig.model');
const { syncCustomerFromLead } = require('../services/lead.service');
const logger = require('../config/logger');

async function seedDatabase({
  adminEmail = process.env.SEED_ADMIN_EMAIL || 'admin@arihantcrm.com',
  adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin@12345',
} = {}) {
  const roleMap = {};
  for (const roleDef of DEFAULT_ROLES) {
    let role = await Role.findOne({ name: roleDef.name });
    if (!role) {
      role = await Role.create(roleDef);
    } else if (
      role.permissions &&
      !role.permissions.customers?.length &&
      roleDef.permissions.customers?.length
    ) {
      role.permissions.customers = roleDef.permissions.customers;
      await role.save();
    }
    roleMap[role.name] = role;
  }

  // Migrate any legacy Super Administrator / Administrator roles to the single Admin role
  const legacyRoles = await Role.find({ name: { $in: ['Super Administrator', 'Administrator'] } });
  if (legacyRoles.length > 0 && roleMap['Admin']) {
    const legacyIds = legacyRoles.map((r) => r._id);
    await User.updateMany(
      { role: { $in: legacyIds } },
      { $set: { role: roleMap['Admin']._id } }
    );
    await Role.deleteMany({ _id: { $in: legacyIds } });
  }

  await SystemConfig.findOneAndUpdate(
    { singletonKey: 'GLOBAL' },
    { $setOnInsert: { singletonKey: 'GLOBAL' } },
    { upsert: true, new: true }
  );

  let adminUser = await User.findOne({ email: adminEmail.toLowerCase() });
  if (!adminUser) {
    adminUser = await User.create({
      name: 'Admin',
      email: adminEmail.toLowerCase(),
      mobile: '9999999999',
      password: adminPassword,
      role: roleMap['Admin']._id,
      isActive: true,
    });
  } else if (adminUser.name === 'Super Administrator') {
    adminUser.name = 'Admin';
    await adminUser.save();
  }

  // Backfill any existing active leads into Customer Directory
  const existingLeads = await Lead.find({ isDeleted: false });
  for (const lead of existingLeads) {
    await syncCustomerFromLead(lead);
  }

  return { roleMap, adminUser };
}

if (require.main === module) {
  (async () => {
    try {
      await connectDB();
      await seedDatabase();
      logger.info('Database seeded successfully');
      await disconnectDB();
      process.exit(0);
    } catch (err) {
      logger.error('Seeding failed', err);
      process.exit(1);
    }
  })();
}

module.exports = { seedDatabase };
