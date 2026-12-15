process.env.NODE_ENV = 'test';

const request = require('supertest');
const app = require('../app');
const { authorize, getEffectiveModulePermissions } = require('../middleware/rbac.middleware');
const { MODULES, PERMISSIONS } = require('../config/constants');
const { DEFAULT_ROLES } = require('../config/roles');
const { diffInMinutes, diffInHours, formatDurationMinutes } = require('../utils/timeCalculations');
const { parsePagination, buildPaginationMeta } = require('../utils/pagination');
const { buildExcelBuffer, parseSpreadsheetBuffer } = require('../utils/excelHandler');
const { buildPdfBuffer } = require('../utils/pdfGenerator');
const { createLeadSchema, transitionStageSchema } = require('../validators/lead.validator');
const { createTransactionSchema } = require('../validators/ledger.validator');
const { createOrderSchema } = require('../validators/order.validator');

describe('ArihantCRM Backend Core, Middleware, Validators & Export Units', () => {
  test('Express app mounts health endpoint and returns 404 for unknown routes', async () => {
    const health = await request(app).get('/api/v1/health');
    expect(health.status).toBe(200);
    expect(health.body.success).toBe(true);
    expect(health.body.service).toBe('ArihantCRM Backend');

    const notFound = await request(app).get('/api/v1/non-existent-route');
    expect(notFound.status).toBe(404);
    expect(notFound.body.success).toBe(false);
  });

  test('RBAC middleware enforces module permissions and custom user overrides', () => {
    const leadRole = DEFAULT_ROLES.find((r) => r.name === 'Lead Management User');
    const user = {
      role: leadRole,
      customPermissions: new Map([[MODULES.LEADS, [PERMISSIONS.VIEW]]]),
    };

    expect(getEffectiveModulePermissions(user, MODULES.LEADS)).toEqual([PERMISSIONS.VIEW]);
    expect(getEffectiveModulePermissions(user, MODULES.LEDGER)).toEqual([]);

    const mwAllow = authorize(MODULES.LEADS, PERMISSIONS.VIEW);
    const nextAllow = jest.fn();
    mwAllow({ user }, {}, nextAllow);
    expect(nextAllow).toHaveBeenCalledWith();

    const mwDeny = authorize(MODULES.LEADS, PERMISSIONS.DELETE);
    const nextDeny = jest.fn();
    mwDeny({ user }, {}, nextDeny);
    expect(nextDeny.mock.calls[0][0].statusCode).toBe(403);
  });

  test('Time calculation and pagination utilities compute accurate metrics', () => {
    const start = new Date('2026-01-01T10:00:00Z');
    const end = new Date('2026-01-01T12:30:00Z');
    expect(diffInMinutes(start, end)).toBe(150);
    expect(diffInHours(start, end)).toBe(2.5);
    expect(formatDurationMinutes(150)).toBe('2h 30m');

    const pag = parsePagination({ page: '2', limit: '10', sortBy: 'leadName', sortOrder: 'asc' });
    expect(pag).toEqual({ page: 2, limit: 10, skip: 10, sort: { leadName: 1 } });
    expect(buildPaginationMeta(25, 2, 10)).toEqual({
      total: 25,
      page: 2,
      limit: 10,
      totalPages: 3,
      hasNextPage: true,
      hasPrevPage: true,
    });
  });

  test('Joi validators validate Lead, Order, and Ledger Transaction rules', () => {
    expect(
      createLeadSchema.validate({ leadName: 'Test Lead', mobileNumber: '9876543210' }).error
    ).toBeUndefined();
    expect(transitionStageSchema.validate({ stage: 'Quotation Sent' }).error).toBeUndefined();

    expect(
      createOrderSchema.validate({
        customerName: 'Apex',
        contactInformation: { mobileNumber: '9876543210' },
        productOrServiceDetails: 'Steel Shaft',
        quantity: 10,
      }).error
    ).toBeUndefined();

    // Ledger transaction cannot have both debit and credit > 0
    const badTx = createTransactionSchema.validate({
      ledgerAccountId: '507f1f77bcf86cd799439011',
      description: 'Test',
      debitAmount: 100,
      creditAmount: 50,
    });
    expect(badTx.error).toBeDefined();
  });

  test('Excel build + parse round-trip and PDF generation work end-to-end', async () => {
    const excelBuf = await buildExcelBuffer({
      sheetName: 'Leads',
      columns: [
        { header: 'Lead Name', key: 'leadName', width: 20 },
        { header: 'Mobile', key: 'mobile', width: 15 },
      ],
      rows: [{ leadName: 'Arihant Client', mobile: '9999988888' }],
    });

    const parsed = await parseSpreadsheetBuffer(Buffer.from(excelBuf), 'leads.xlsx');
    expect(parsed.length).toBe(1);
    expect(parsed[0].data.lead_name).toBe('Arihant Client');
    expect(String(parsed[0].data.mobile)).toBe('9999988888');

    const pdfBuf = await buildPdfBuffer({
      title: 'Customer Ledger Statement',
      metadata: [['Account', 'Apex Industries']],
      columns: [
        { header: 'Date', key: 'date' },
        { header: 'Debit', key: 'debit' },
      ],
      rows: [{ date: '2026-01-01', debit: 5000 }],
    });
    expect(Buffer.isBuffer(pdfBuf)).toBe(true);
    expect(pdfBuf.slice(0, 5).toString()).toBe('%PDF-');
  });
});
