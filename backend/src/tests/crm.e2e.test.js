process.env.NODE_ENV = 'test';

const request = require('supertest');
const app = require('../app');
const { connectTestDB, clearTestDB, closeTestDB } = require('./setup');
const { seedDatabase } = require('../seeders/seedInitialData');
const { buildExcelBuffer } = require('../utils/excelHandler');
const { runFollowUpReminderCheck } = require('../jobs/followUpReminder.job');
const { runOrderDelayCheck } = require('../jobs/orderDelay.job');

describe('ArihantCRM End-to-End Backend Suite', () => {
  let adminToken;
  let adminRefreshToken;
  let leadUserToken;
  let roleMap;

  beforeAll(async () => {
    await connectTestDB();
  }, 30000);

  beforeEach(async () => {
    await clearTestDB();
    const seeded = await seedDatabase();
    roleMap = seeded.roleMap;

    const loginRes = await request(app).post('/api/v1/auth/login').send({
      email: 'admin@arihantcrm.com',
      password: 'Admin@12345',
    });
    expect(loginRes.status).toBe(200);
    adminToken = loginRes.body.data.accessToken;
    adminRefreshToken = loginRes.body.data.refreshToken;

    await request(app)
      .post('/api/v1/admin/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Lead Operator',
        email: 'leaduser@arihantengineering.com',
        password: 'User@12345',
        roleId: roleMap['Lead Management User']._id.toString(),
      });

    const userLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'leaduser@arihantengineering.com',
      password: 'User@12345',
    });
    leadUserToken = userLogin.body.data.accessToken;
  }, 30000);

  afterAll(async () => {
    await closeTestDB();
  }, 30000);

  test('Auth lifecycle, Admin config/roles/audit, and RBAC enforcement', async () => {
    const health = await request(app).get('/api/v1/health');
    expect(health.status).toBe(200);
    expect(health.body.success).toBe(true);

    const meRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.role.name).toBe('Admin');

    const refreshRes = await request(app)
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: adminRefreshToken });
    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.data.accessToken).toBeTruthy();

    const configRes = await request(app)
      .get('/api/v1/admin/config')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(configRes.status).toBe(200);
    expect(configRes.body.data.leadStages.length).toBe(8);

    const rolesRes = await request(app)
      .get('/api/v1/admin/roles')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(rolesRes.status).toBe(200);
    expect(rolesRes.body.data.length).toBe(5);

    const auditRes = await request(app)
      .get('/api/v1/admin/audit-logs')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(auditRes.status).toBe(200);
    expect(auditRes.body.data.length).toBeGreaterThan(0);

    // RBAC checks for Lead Management User
    const leadsRes = await request(app)
      .get('/api/v1/leads')
      .set('Authorization', `Bearer ${leadUserToken}`);
    expect(leadsRes.status).toBe(200);

    const adminForbidden = await request(app)
      .get('/api/v1/admin/users')
      .set('Authorization', `Bearer ${leadUserToken}`);
    expect(adminForbidden.status).toBe(403);

    const ledgerForbidden = await request(app)
      .get('/api/v1/ledger/accounts')
      .set('Authorization', `Bearer ${leadUserToken}`);
    expect(ledgerForbidden.status).toBe(403);
  }, 30000);

  test('Lead lifecycle: CRUD, stage transitions, pipeline, follow-ups, bulk import/export & notifications', async () => {
    const createRes = await request(app)
      .post('/api/v1/leads')
      .set('Authorization', `Bearer ${leadUserToken}`)
      .send({
        leadName: 'Precision CNC Shaft Enquiry',
        companyName: 'Apex Industries',
        contactPerson: 'Rajesh Patel',
        mobileNumber: '9876543210',
        email: 'rajesh@apex.example.com',
        category: 'Hot Lead',
        requirementDetails: '500 units SS304 machined shafts',
      });
    expect(createRes.status).toBe(201);
    const leadId = createRes.body.data._id;

    const stage1 = await request(app)
      .patch(`/api/v1/leads/${leadId}/stage`)
      .set('Authorization', `Bearer ${leadUserToken}`)
      .send({ stage: 'Initial Discussion', remarks: 'Discussed tolerances' });
    expect(stage1.status).toBe(200);
    expect(stage1.body.data.firstResponseAt).toBeTruthy();

    await request(app)
      .patch(`/api/v1/leads/${leadId}/stage`)
      .set('Authorization', `Bearer ${leadUserToken}`)
      .send({ stage: 'Quotation Preparation' });

    const stageSent = await request(app)
      .patch(`/api/v1/leads/${leadId}/stage`)
      .set('Authorization', `Bearer ${leadUserToken}`)
      .send({ stage: 'Quotation Sent' });
    expect(stageSent.status).toBe(200);
    expect(stageSent.body.data.quotationSentAt).toBeTruthy();

    const pipelineRes = await request(app)
      .get('/api/v1/leads/pipeline')
      .set('Authorization', `Bearer ${leadUserToken}`);
    expect(pipelineRes.status).toBe(200);
    expect(pipelineRes.body.data.stageBreakdown.length).toBe(8);

    // Schedule overdue follow-up and run reminder cron check
    const yesterday = new Date(Date.now() - 24 * 3600000).toISOString();
    const followUpRes = await request(app)
      .post('/api/v1/follow-ups')
      .set('Authorization', `Bearer ${leadUserToken}`)
      .send({
        leadId,
        scheduledDate: yesterday,
        nextRequirement: 'Confirm quotation acceptance',
      });
    expect(followUpRes.status).toBe(201);

    await runFollowUpReminderCheck();
    const notifRes = await request(app)
      .get('/api/v1/notifications')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(notifRes.status).toBe(200);
    expect(notifRes.body.data.notifications.some((n) => n.type === 'OVERDUE_FOLLOWUP')).toBe(true);

    const readAllRes = await request(app)
      .patch('/api/v1/notifications/read-all')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(readAllRes.status).toBe(200);

    // Bulk Excel import + export
    const excelBuffer = await buildExcelBuffer({
      sheetName: 'Leads',
      columns: [
        { header: 'lead_name', key: 'lead_name', width: 20 },
        { header: 'mobile_number', key: 'mobile_number', width: 15 },
        { header: 'company_name', key: 'company_name', width: 20 },
      ],
      rows: [
        { lead_name: 'Bulk Lead 1', mobile_number: '9988776655', company_name: 'Zenith Co' },
        { lead_name: 'Bulk Lead 2', mobile_number: '9988776644', company_name: 'Nova Works' },
      ],
    });

    const importRes = await request(app)
      .post('/api/v1/leads/bulk/import')
      .set('Authorization', `Bearer ${leadUserToken}`)
      .attach('file', Buffer.from(excelBuffer), 'leads.xlsx');
    expect(importRes.status).toBe(201);
    expect(importRes.body.data.importedCount).toBe(2);

    const exportRes = await request(app)
      .get('/api/v1/leads/export/excel')
      .set('Authorization', `Bearer ${leadUserToken}`);
    expect(exportRes.status).toBe(200);
    expect(exportRes.headers['content-type']).toContain('spreadsheetml');
  }, 30000);

  test('Order & Vendor + Ledger + Dashboard + Reports (JSON/PDF/Excel) + WhatsApp/Email', async () => {
    const vendorRes = await request(app)
      .post('/api/v1/vendors')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        vendorName: 'Shree Heat Treatment',
        mobileNumber: '9123456789',
        email: 'vendor@shreeheat.example.com',
        activityCategory: 'Heat Treatment',
      });
    expect(vendorRes.status).toBe(201);
    const vendorId = vendorRes.body.data._id;

    const pastDate = new Date(Date.now() - 48 * 3600000).toISOString();
    const orderRes = await request(app)
      .post('/api/v1/orders')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        customerName: 'Apex Industries',
        contactInformation: {
          mobileNumber: '9876543210',
          email: 'orders@apex.example.com',
        },
        productOrServiceDetails: 'Hardened Steel Gears',
        quantity: 100,
        pricingInformation: { unitPrice: 500 },
        assignedVendor: vendorId,
        expectedDeliveryDate: pastDate,
        currentStatus: 'Vendor Pending',
      });
    expect(orderRes.status).toBe(201);
    const orderId = orderRes.body.data._id;
    expect(orderRes.body.data.pricingInformation.totalAmount).toBe(50000);

    await runOrderDelayCheck();
    const monitoringRes = await request(app)
      .get('/api/v1/orders/monitoring')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(monitoringRes.status).toBe(200);
    expect(monitoringRes.body.data.delayedCount).toBe(1);

    const statusRes = await request(app)
      .patch(`/api/v1/orders/${orderId}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'Processing', internalRemarks: 'Heat treatment started' });
    expect(statusRes.status).toBe(200);
    expect(statusRes.body.data.currentStatus).toBe('Processing');

    // Customer Ledger + Debit + Credit
    const ledgerAccRes = await request(app)
      .post('/api/v1/ledger/accounts')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        accountType: 'Customer',
        accountName: 'Apex Industries',
        mobileNumber: '9876543210',
        email: 'accounts@apex.example.com',
        openingBalance: 10000,
      });
    expect(ledgerAccRes.status).toBe(201);
    const accountId = ledgerAccRes.body.data._id;

    const debitTx = await request(app)
      .post('/api/v1/ledger/transactions')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        ledgerAccountId: accountId,
        description: 'Invoice for Hardened Steel Gears',
        debitAmount: 50000,
        linkedOrder: orderId,
      });
    expect(debitTx.status).toBe(201);
    expect(debitTx.body.data.account.currentBalance).toBe(60000);

    const creditTx = await request(app)
      .post('/api/v1/ledger/transactions')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        ledgerAccountId: accountId,
        description: 'Part payment via NEFT',
        creditAmount: 25000,
        paymentMode: 'NEFT/RTGS',
      });
    expect(creditTx.status).toBe(201);
    expect(creditTx.body.data.account.currentBalance).toBe(35000);

    const pdfRes = await request(app)
      .get(`/api/v1/ledger/accounts/${accountId}/export/pdf`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers['content-type']).toContain('application/pdf');

    const excelRes = await request(app)
      .get(`/api/v1/ledger/accounts/${accountId}/export/excel`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(excelRes.status).toBe(200);
    expect(excelRes.headers['content-type']).toContain('spreadsheetml');

    // WhatsApp + Email + Inbound Email
    const waRes = await request(app)
      .post('/api/v1/communications/send')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        channel: 'WhatsApp',
        entityType: 'Order',
        entityId: orderId,
        messageBody: 'Your order is currently in Processing stage.',
      });
    expect(waRes.status).toBe(201);

    const inboundRes = await request(app)
      .post('/api/v1/communications/webhooks/email-inbound')
      .send({
        fromEmail: 'orders@apex.example.com',
        subject: 'Re: Order Status',
        messageBody: 'Thanks for the update.',
      });
    expect(inboundRes.status).toBe(201);

    const historyRes = await request(app)
      .get(`/api/v1/communications/history?entityId=${orderId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(historyRes.status).toBe(200);
    expect(historyRes.body.data.length).toBe(2);

    // Dashboard & Reports
    const dashRes = await request(app)
      .get('/api/v1/dashboard')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(dashRes.status).toBe(200);
    expect(dashRes.body.data.orderDashboard.totalOrders).toBe(1);
    expect(dashRes.body.data.kpis.totalOutstandingReceivables).toBe(35000);

    const orderReportPdf = await request(app)
      .get('/api/v1/reports/orders?format=pdf')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(orderReportPdf.status).toBe(200);
    expect(orderReportPdf.headers['content-type']).toContain('application/pdf');

    const ledgerReportJson = await request(app)
      .get('/api/v1/reports/ledger?format=json')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(ledgerReportJson.status).toBe(200);
    expect(ledgerReportJson.body.data.total).toBe(2);
  }, 30000);
});
