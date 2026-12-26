const reportService = require('../services/report.service');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { MODULES } = require('../config/constants');
const { logActivity } = require('../utils/auditLogger');

function sendReportResponse(res, result, format, baseFilename) {
  if (format === 'excel') {
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader('Content-Disposition', `attachment; filename="${baseFilename}.xlsx"`);
    return res.status(200).send(Buffer.from(result));
  }
  if (format === 'pdf') {
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${baseFilename}.pdf"`);
    return res.status(200).send(result);
  }
  return ApiResponse.send(res, 200, result, 'Report generated successfully');
}

const getLeadReport = asyncHandler(async (req, res) => {
  const result = await reportService.getLeadPerformanceReport(req.query);
  if (req.query.format === 'excel' || req.query.format === 'pdf') {
    await logActivity({
      actor: req.user._id,
      module: MODULES.REPORTS,
      action: 'LEAD_REPORT_EXPORTED',
      details: { format: req.query.format },
      ipAddress: req.ip,
    });
  }
  return sendReportResponse(res, result, req.query.format, 'lead-performance-report');
});

const getOrderReport = asyncHandler(async (req, res) => {
  const result = await reportService.getOrderPerformanceReport(req.query);
  if (req.query.format === 'excel' || req.query.format === 'pdf') {
    await logActivity({
      actor: req.user._id,
      module: MODULES.REPORTS,
      action: 'ORDER_REPORT_EXPORTED',
      details: { format: req.query.format },
      ipAddress: req.ip,
    });
  }
  return sendReportResponse(res, result, req.query.format, 'order-performance-report');
});

const getLedgerReport = asyncHandler(async (req, res) => {
  const result = await reportService.getLedgerPerformanceReport(req.query);
  if (req.query.format === 'excel' || req.query.format === 'pdf') {
    await logActivity({
      actor: req.user._id,
      module: MODULES.REPORTS,
      action: 'LEDGER_REPORT_EXPORTED',
      details: { format: req.query.format },
      ipAddress: req.ip,
    });
  }
  return sendReportResponse(res, result, req.query.format, 'ledger-performance-report');
});

const getDailySnapshotReport = asyncHandler(async (req, res) => {
  const result = await reportService.getDailyClosingSnapshotReport(req.query);
  if (req.query.format === 'excel') {
    await logActivity({
      actor: req.user._id,
      module: MODULES.REPORTS,
      action: 'DAILY_SNAPSHOT_EXPORTED',
      details: { format: 'excel' },
      ipAddress: req.ip,
    });
  }
  return sendReportResponse(res, result, req.query.format, 'daily-closing-snapshot');
});

module.exports = {
  getLeadReport,
  getOrderReport,
  getLedgerReport,
  getDailySnapshotReport,
};
