process.env.NODE_ENV = 'test';

const request = require('supertest');
const app = require('../app');
const Lead = require('../models/Lead.model');
const { connectTestDB, clearTestDB, closeTestDB } = require('./setup');
const { seedDatabase } = require('../seeders/seedInitialData');
const { buildExcelBuffer, parseSpreadsheetBuffer } = require('../utils/excelHandler');
const { runFollowUpReminderCheck } = require('../jobs/followUpReminder.job');

describe('Lead, Follow-Up & Customer Directory End-to-End Flow', () => {
  let adminToken;
  let leadUserToken;
  let roleMap;

  beforeAll(async () => {
    await connectTestDB();
  }, 30000);

  beforeEach(async () => {
    await clearTestDB();
    const seeded = await seedDatabase();
    roleMap = seeded.roleMap;

    const adminLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'admin@arihantcrm.com',
      password: 'Admin@12345',
    });
    expect(adminLogin.status).toBe(200);
    adminToken = adminLogin.body.data.accessToken;

    const createLeadUser = await request(app)
      .post('/api/v1/admin/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Krishna Lead User',
        email: 'krishna.lead@arihantcrm.com',
        password: 'Lead@12345',
        roleId: roleMap['Lead Management User']._id.toString(),
      });
    expect(createLeadUser.status).toBe(201);

    const leadUserLogin = await request(app).post('/api/v1/auth/login').send({
      email: 'krishna.lead@arihantcrm.com',
      password: 'Lead@12345',
    });
    expect(leadUserLogin.status).toBe(200);
    leadUserToken = leadUserLogin.body.data.accessToken;
  }, 30000);

  afterAll(async () => {
    await closeTestDB();
  }, 30000);

  test('1. RBAC: Lead Management User has Leads/FollowUps/Customers access but is blocked from Admin & Ledger', async () => {
    const leadsAllowed = await request(app)
      .get('/api/v1/leads')
      .set('Authorization', `Bearer ${leadUserToken}`);
    expect(leadsAllowed.status).toBe(200);

    const customersAllowed = await request(app)
      .get('/api/v1/customers')
      .set('Authorization', `Bearer ${leadUserToken}`);
    expect(customersAllowed.status).toBe(200);

    const adminBlocked = await request(app)
      .get('/api/v1/admin/users')
      .set('Authorization', `Bearer ${leadUserToken}`);
    expect(adminBlocked.status).toBe(403);

    const ledgerBlocked = await request(app)
      .get('/api/v1/ledger/accounts')
      .set('Authorization', `Bearer ${leadUserToken}`);
    expect(ledgerBlocked.status).toBe(403);
  }, 30000);

  test('2. Lead Creation, 8-Stage Progression, Time-Tracking & Activity History', async () => {
    const futureFollowUp = new Date(Date.now() + 48 * 3600000).toISOString();
    const createRes = await request(app)
      .post('/api/v1/leads')
      .set('Authorization', `Bearer ${leadUserToken}`)
      .send({
        leadName: 'SS316 Impeller Machining',
        companyName: 'Bharat Pumps Ltd',
        contactPerson: 'Amit Shah',
        mobileNumber: '9825012345',
        email: 'amit@bharatpumps.example.com',
        businessAddress: 'GIDC Vatva, Ahmedabad',
        leadSource: 'Website',
        requirementDetails: '250 precision CNC machined impellers',
        enquiryDescription: 'Urgent Q1 batch requirement',
        category: 'Hot Lead',
        currentStage: 'Enquiry Received',
        followUpDate: futureFollowUp,
        internalRemarks: 'High margin prospect',
      });
    expect(createRes.status).toBe(201);
    const leadId = createRes.body.data._id;

    // Step through stages
    const s1 = await request(app)
      .patch(`/api/v1/leads/${leadId}/stage`)
      .set('Authorization', `Bearer ${leadUserToken}`)
      .send({ stage: 'Initial Discussion', remarks: 'Called client to clarify drawings' });
    expect(s1.status).toBe(200);
    expect(s1.body.data.firstResponseAt).toBeTruthy();
    expect(typeof s1.body.data.responseTimeMinutes).toBe('number');

    const s2 = await request(app)
      .patch(`/api/v1/leads/${leadId}/stage`)
      .set('Authorization', `Bearer ${leadUserToken}`)
      .send({ stage: 'Quotation Preparation', remarks: 'Costing in progress' });
    expect(s2.status).toBe(200);
    expect(s2.body.data.quotationPreparedAt).toBeTruthy();

    const s3 = await request(app)
      .patch(`/api/v1/leads/${leadId}/stage`)
      .set('Authorization', `Bearer ${leadUserToken}`)
      .send({ stage: 'Quotation Sent', remarks: 'Sent quote #AEW-2026-01' });
    expect(s3.status).toBe(200);
    expect(s3.body.data.quotationSentAt).toBeTruthy();
    expect(typeof s3.body.data.quotationTurnaroundMinutes).toBe('number');

    const s4 = await request(app)
      .patch(`/api/v1/leads/${leadId}/stage`)
      .set('Authorization', `Bearer ${leadUserToken}`)
      .send({ stage: 'Converted / Closed', remarks: 'PO received' });
    expect(s4.status).toBe(200);
    expect(s4.body.data.convertedAt).toBeTruthy();
    expect(s4.body.data.category).toBe('Converted Lead');

    const detailRes = await request(app)
      .get(`/api/v1/leads/${leadId}`)
      .set('Authorization', `Bearer ${leadUserToken}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.data.history.length).toBeGreaterThanOrEqual(5);
    expect(detailRes.body.data.followUps.length).toBe(1);

    // Verify Lead auto-synced into Customer Directory
    const syncedCustomers = await request(app)
      .get('/api/v1/customers?search=9825012345')
      .set('Authorization', `Bearer ${leadUserToken}`);
    expect(syncedCustomers.status).toBe(200);
    expect(syncedCustomers.body.data.length).toBe(1);
    expect(syncedCustomers.body.data[0].customerName).toBe('SS316 Impeller Machining');
    expect(syncedCustomers.body.data[0].linkedLead).toBe(leadId);
  }, 30000);

  test('3. Pipeline & Stalled-Lead Detection + Follow-Up Overdue/Complete + Bulk Excel + Customer Directory', async () => {
    // Create a lead and backdate stageEnteredAt to simulate a stalled lead (>72h)
    const createRes = await request(app)
      .post('/api/v1/leads')
      .set('Authorization', `Bearer ${leadUserToken}`)
      .send({
        leadName: 'Stalled Gear Shaft Lead',
        companyName: 'Gujarat Gears',
        mobileNumber: '9879011223',
        email: 'sales@gujaratgears.example.com',
        category: 'Warm Lead',
      });
    expect(createRes.status).toBe(201);
    const leadId = createRes.body.data._id;

    await Lead.findByIdAndUpdate(leadId, {
      stageEnteredAt: new Date(Date.now() - 96 * 3600000),
    });

    const pipelineRes = await request(app)
      .get('/api/v1/leads/pipeline')
      .set('Authorization', `Bearer ${leadUserToken}`);
    expect(pipelineRes.status).toBe(200);
    expect(pipelineRes.body.data.stalledCount).toBe(1);
    expect(pipelineRes.body.data.stalledLeads[0]._id).toBe(leadId);

    // Overdue follow-up -> cron notification -> complete with remarks
    const overdueRes = await request(app)
      .post('/api/v1/follow-ups')
      .set('Authorization', `Bearer ${leadUserToken}`)
      .send({
        leadId,
        scheduledDate: new Date(Date.now() - 24 * 3600000).toISOString(),
        nextRequirement: 'Send revised quote',
        remarks: 'Client asked for 5% discount',
      });
    expect(overdueRes.status).toBe(201);
    const followUpId = overdueRes.body.data._id;

    await runFollowUpReminderCheck();

    const overdueList = await request(app)
      .get('/api/v1/follow-ups?bucket=overdue')
      .set('Authorization', `Bearer ${leadUserToken}`);
    expect(overdueList.status).toBe(200);
    expect(overdueList.body.data.some((f) => f._id === followUpId)).toBe(true);

    const completeRes = await request(app)
      .patch(`/api/v1/follow-ups/${followUpId}`)
      .set('Authorization', `Bearer ${leadUserToken}`)
      .send({
        status: 'Completed',
        completionRemarks: 'Revised quote sent and approved on call',
      });
    expect(completeRes.status).toBe(200);
    expect(completeRes.body.data.status).toBe('Completed');
    expect(completeRes.body.data.completionRemarks).toBe(
      'Revised quote sent and approved on call'
    );
    expect(completeRes.body.data.completedAt).toBeTruthy();

    // Bulk category assign + Excel Import + Excel Export round-trip
    const bulkCatRes = await request(app)
      .patch('/api/v1/leads/bulk/category')
      .set('Authorization', `Bearer ${leadUserToken}`)
      .send({ leadIds: [leadId], category: 'Hot Lead' });
    expect(bulkCatRes.status).toBe(200);
    expect(bulkCatRes.body.data.modifiedCount).toBe(1);

    const excelBuf = await buildExcelBuffer({
      sheetName: 'Leads',
      columns: [
        { header: 'lead_name', key: 'lead_name', width: 20 },
        { header: 'mobile_number', key: 'mobile_number', width: 15 },
      ],
      rows: [{ lead_name: 'Excel Lead A', mobile_number: '9911223344' }],
    });

    const importRes = await request(app)
      .post('/api/v1/leads/bulk/import')
      .set('Authorization', `Bearer ${leadUserToken}`)
      .attach('file', Buffer.from(excelBuf), 'leads.xlsx');
    expect(importRes.status).toBe(201);
    expect(importRes.body.data.importedCount).toBe(1);

    const exportRes = await request(app)
      .get('/api/v1/leads/export/excel')
      .set('Authorization', `Bearer ${leadUserToken}`)
      .buffer(true)
      .parse((res, cb) => {
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => cb(null, Buffer.concat(chunks)));
      });
    expect(exportRes.status).toBe(200);
    const parsedExport = await parseSpreadsheetBuffer(exportRes.body, 'leads.xlsx');
    expect(parsedExport.length).toBeGreaterThanOrEqual(2);

    // Customer Directory create + detail linked to lead
    const custRes = await request(app)
      .post('/api/v1/customers')
      .set('Authorization', `Bearer ${leadUserToken}`)
      .send({
        customerName: 'Gujarat Gears',
        companyName: 'Gujarat Gears Pvt Ltd',
        mobileNumber: '9879011223',
        email: 'sales@gujaratgears.example.com',
        linkedLead: leadId,
      });
    expect(custRes.status).toBe(201);

    const custDetail = await request(app)
      .get(`/api/v1/customers/${custRes.body.data._id}`)
      .set('Authorization', `Bearer ${leadUserToken}`);
    expect(custDetail.status).toBe(200);
    expect(custDetail.body.data.customer.linkedLead._id).toBe(leadId);
  }, 30000);
});
