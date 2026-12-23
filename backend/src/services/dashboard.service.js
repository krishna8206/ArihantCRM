const Lead = require('../models/Lead.model');
const FollowUp = require('../models/FollowUp.model');
const Order = require('../models/Order.model');
const LedgerAccount = require('../models/LedgerAccount.model');
const Transaction = require('../models/Transaction.model');

async function getConsolidatedDashboard() {
  const now = new Date();

  const [
    totalLeads,
    leadByCategory,
    leadByStage,
    leadBySource,
    pendingFollowUps,
    overdueFollowUps,
    leadTimingAgg,
    totalOrders,
    orderByStatus,
    delayedOrdersCount,
    vendorOrderDistribution,
    ledgerAgg,
    monthlyLeads,
    monthlyOrders,
  ] = await Promise.all([
    Lead.countDocuments({ isDeleted: false }),
    Lead.aggregate([
      { $match: { isDeleted: false } },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]),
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
    Lead.aggregate([
      { $match: { isDeleted: false } },
      {
        $group: {
          _id: { $ifNull: ['$leadSource', 'Direct'] },
          totalLeads: { $sum: 1 },
          qualifiedCount: {
            $sum: { $cond: [{ $ne: ['$isProspect', true] }, 1, 0] },
          },
          convertedCount: {
            $sum: { $cond: [{ $ne: ['$convertedAt', null] }, 1, 0] },
          },
          avgResponseMinutes: { $avg: '$responseTimeMinutes' },
        },
      },
      { $sort: { totalLeads: -1 } },
    ]),
    FollowUp.countDocuments({ status: 'Pending', scheduledDate: { $gte: now } }),
    FollowUp.countDocuments({ status: 'Pending', scheduledDate: { $lt: now } }),
    Lead.aggregate([
      { $match: { isDeleted: false } },
      {
        $group: {
          _id: null,
          avgResponseMinutes: { $avg: '$responseTimeMinutes' },
          avgConversionMinutes: { $avg: '$conversionTimeMinutes' },
          avgTimeSpentMinutes: {
            $avg: {
              $divide: [
                { $subtract: [{ $ifNull: ['$convertedAt', now] }, '$leadCreationDate'] },
                60000,
              ],
            },
          },
          convertedCount: {
            $sum: { $cond: [{ $ne: ['$convertedAt', null] }, 1, 0] },
          },
        },
      },
    ]),
    Order.countDocuments({ isDeleted: false }),
    Order.aggregate([
      { $match: { isDeleted: false } },
      { $group: { _id: '$currentStatus', count: { $sum: 1 } } },
    ]),
    Order.countDocuments({
      isDeleted: false,
      expectedDeliveryDate: { $lt: now },
      currentStatus: { $nin: ['Completed', 'Delivered', 'Cancelled'] },
    }),
    Order.aggregate([
      { $match: { isDeleted: false, assignedVendor: { $ne: null } } },
      { $group: { _id: '$assignedVendor', count: { $sum: 1 } } },
      {
        $lookup: {
          from: 'vendors',
          localField: '_id',
          foreignField: '_id',
          as: 'vendor',
        },
      },
      { $unwind: { path: '$vendor', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          vendorId: '$_id',
          vendorName: { $ifNull: ['$vendor.vendorName', 'Unassigned'] },
          count: 1,
        },
      },
    ]),
    LedgerAccount.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: '$accountType',
          totalBalance: { $sum: '$currentBalance' },
          totalDebit: { $sum: '$totalDebit' },
          totalCredit: { $sum: '$totalCredit' },
        },
      },
    ]),
    Lead.aggregate([
      { $match: { isDeleted: false } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$leadCreationDate' } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 12 },
    ]),
    Order.aggregate([
      { $match: { isDeleted: false } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m', date: '$orderDate' } },
          count: { $sum: 1 },
          totalValue: { $sum: '$pricingInformation.totalAmount' },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 12 },
    ]),
  ]);

  const timing = leadTimingAgg[0] || {
    avgResponseMinutes: 0,
    avgConversionMinutes: 0,
    avgTimeSpentMinutes: 0,
    convertedCount: 0,
  };
  const nowMs = now.getTime();

  const completedOrderCount =
    (orderByStatus.find((s) => s._id === 'Completed')?.count || 0) +
    (orderByStatus.find((s) => s._id === 'Delivered')?.count || 0);
  const pendingOrderCount =
    (orderByStatus.find((s) => s._id === 'Pending Order')?.count || 0) +
    (orderByStatus.find((s) => s._id === 'Vendor Pending')?.count || 0);

  const customerLedger = ledgerAgg.find((l) => l._id === 'Customer') || {
    totalBalance: 0,
    totalDebit: 0,
    totalCredit: 0,
  };
  const vendorLedger = ledgerAgg.find((l) => l._id === 'Vendor') || {
    totalBalance: 0,
    totalDebit: 0,
    totalCredit: 0,
  };

  return {
    leadDashboard: {
      totalLeads,
      pendingFollowUps,
      overdueFollowUps,
      categoryDistribution: leadByCategory.map((c) => ({ label: c._id, count: c.count })),
      stageDistribution: leadByStage.map((s) => ({ label: s._id, count: s.count })),
      stagePendingDuration: leadByStage.map((s) => ({
        label: s._id,
        avgPendingHours: s.avgStageEnteredAt
          ? Number(((nowMs - s.avgStageEnteredAt) / 3600000).toFixed(2))
          : 0,
      })),
      sourcePerformance: leadBySource.map((src) => ({
        source: src._id || 'Direct',
        totalLeads: src.totalLeads,
        qualifiedCount: src.qualifiedCount,
        convertedCount: src.convertedCount,
        conversionRate: src.totalLeads
          ? Number(((src.convertedCount / src.totalLeads) * 100).toFixed(1))
          : 0,
        avgResponseMinutes: Number((src.avgResponseMinutes || 0).toFixed(1)),
      })),
      convertedLeads: timing.convertedCount,
    },
    orderDashboard: {
      totalOrders,
      completedOrders: completedOrderCount,
      pendingOrders: pendingOrderCount,
      delayedOrders: delayedOrdersCount,
      statusDistribution: orderByStatus.map((s) => ({ label: s._id, count: s.count })),
      vendorOrderDistribution,
    },
    ledgerDashboard: {
      totalReceivables: Math.max(0, customerLedger.totalBalance),
      totalPayables: Math.max(0, vendorLedger.totalBalance),
      customerDebitTotal: customerLedger.totalDebit,
      customerCreditTotal: customerLedger.totalCredit,
      vendorDebitTotal: vendorLedger.totalDebit,
      vendorCreditTotal: vendorLedger.totalCredit,
    },
    kpis: {
      averageLeadResponseMinutes: Number((timing.avgResponseMinutes || 0).toFixed(2)),
      averageLeadTimeSpentMinutes: Number((timing.avgTimeSpentMinutes || 0).toFixed(2)),
      averageLeadConversionMinutes: Number((timing.avgConversionMinutes || 0).toFixed(2)),
      leadConversionRatePercent: totalLeads
        ? Number(((timing.convertedCount / totalLeads) * 100).toFixed(2))
        : 0,
      orderCompletionRatePercent: totalOrders
        ? Number(((completedOrderCount / totalOrders) * 100).toFixed(2))
        : 0,
      pendingOrderPercent: totalOrders
        ? Number(((pendingOrderCount / totalOrders) * 100).toFixed(2))
        : 0,
      totalOutstandingReceivables: Math.max(0, customerLedger.totalBalance),
      totalOutstandingPayables: Math.max(0, vendorLedger.totalBalance),
    },
    charts: {
      monthlyLeadTrend: monthlyLeads.map((m) => ({ month: m._id, count: m.count })),
      monthlyOrderTrend: monthlyOrders.map((m) => ({
        month: m._id,
        count: m.count,
        totalValue: m.totalValue,
      })),
    },
  };
}

async function getRecentActivity() {
  const [recentLeads, recentOrders, recentTransactions] = await Promise.all([
    Lead.find({ isDeleted: false })
      .select('leadName companyName category currentStage leadCreationDate')
      .sort({ createdAt: -1 })
      .limit(5),
    Order.find({ isDeleted: false })
      .select('orderNumber customerName currentStatus orderDate')
      .sort({ createdAt: -1 })
      .limit(5),
    Transaction.find()
      .populate('ledgerAccount', 'accountName accountType')
      .sort({ createdAt: -1 })
      .limit(5),
  ]);

  return { recentLeads, recentOrders, recentTransactions };
}

module.exports = {
  getConsolidatedDashboard,
  getRecentActivity,
};
