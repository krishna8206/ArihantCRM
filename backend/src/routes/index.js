const express = require('express');
const authRoutes = require('./v1/auth.routes');
const adminRoutes = require('./v1/admin.routes');
const leadRoutes = require('./v1/lead.routes');
const followUpRoutes = require('./v1/followUp.routes');
const customerRoutes = require('./v1/customer.routes');
const vendorRoutes = require('./v1/vendor.routes');
const orderRoutes = require('./v1/order.routes');
const ledgerRoutes = require('./v1/ledger.routes');
const dashboardRoutes = require('./v1/dashboard.routes');
const reportRoutes = require('./v1/report.routes');
const communicationRoutes = require('./v1/communication.routes');
const notificationRoutes = require('./v1/notification.routes');

const router = express.Router();

router.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    service: 'ArihantCRM Backend',
    timestamp: new Date().toISOString(),
  });
});

router.use('/auth', authRoutes);
router.use('/admin', adminRoutes);
router.use('/leads', leadRoutes);
router.use('/follow-ups', followUpRoutes);
router.use('/customers', customerRoutes);
router.use('/vendors', vendorRoutes);
router.use('/orders', orderRoutes);
router.use('/ledger', ledgerRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/reports', reportRoutes);
router.use('/communications', communicationRoutes);
router.use('/notifications', notificationRoutes);

module.exports = router;
