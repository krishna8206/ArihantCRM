process.env.NODE_ENV = 'test';

const fs = require('fs');
const path = require('path');
const request = require('supertest');
const app = require('../app');
const { connectTestDB, clearTestDB, closeTestDB } = require('./setup');
const { seedDatabase } = require('../seeders/seedInitialData');
const { buildExcelBuffer } = require('../utils/excelHandler');
const { runFollowUpReminderCheck } = require('../jobs/followUpReminder.job');
const { runStalledLeadCheck } = require('../jobs/stalledLead.job');
const { runOrderDelayCheck } = require('../jobs/orderDelay.job');
const { runLedgerReminderCheck } = require('../jobs/ledgerReminder.job');

const results = [];

async function checkEndpoint(moduleName, method, url, expectedStatus, fn) {
  const start = Date.now();
  const res = await fn();
  const durationMs = Date.now() - start;
  const passed = Array.isArray(expectedStatus)
    ? expectedStatus.includes(res.status)
    : res.status === expectedStatus;

  results.push({
    module: moduleName,
    method,
    endpoint: url,
    expectedStatus: Array.isArray(expectedStatus) ? expectedStatus.join('/') : expectedStatus,
    actualStatus: res.status,
    durationMs,
    passed,
  });

  if (!passed) {
    throw new Error(
      `[${moduleName}] ${method} ${url} expected ${expectedStatus}, got ${res.status}: ${JSON.stringify(res.body)}`
    );
  }
  return res;
}

async function main() {
  if (!process.env.TEST_MONGODB_URI) {
    throw new Error('TEST_MONGODB_URI is required to run the full API report.');
  }

  await connectTestDB();
  await clearTestDB();
  const { roleMap } = await seedDatabase();

  // 1. Health
  await checkEndpoint('System', 'GET', '/api/v1/health', 200, () =>
    request(app).get('/api/v1/health')
  );

  // 2. Auth
  const loginRes = await checkEndpoint('Auth', 'POST', '/api/v1/auth/login', 200, () =>
    request(app).post('/api/v1/auth/login').send({
      email: 'admin@arihantcrm.com',
      password: 'Admin@12345',
    })
  );
  const adminToken = loginRes.body.data.accessToken;
  const refreshToken = loginRes.body.data.refreshToken;
  const authHeader = { Authorization: `Bearer ${adminToken}` };

  await checkEndpoint('Auth', 'GET', '/api/v1/auth/me', 200, () =>
    request(app).get('/api/v1/auth/me').set(authHeader)
  );

  const refreshRes = await checkEndpoint('Auth', 'POST', '/api/v1/auth/refresh', 200, () =>
    request(app).post('/api/v1/auth/refresh').send({ refreshToken })
  );
  const newRefreshToken = refreshRes.body.data.refreshToken;

  // 3. Admin & RBAC
  await checkEndpoint('Admin', 'GET', '/api/v1/admin/users', 200, () =>
    request(app).get('/api/v1/admin/users').set(authHeader)
  );

  const createUserRes = await checkEndpoint('Admin', 'POST', '/api/v1/admin/users', 201, () =>
    request(app)
      .post('/api/v1/admin/users')
      .set(authHeader)
      .send({
        name: 'Order Operator',
        email: 'orderop@arihantengineering.com',
        password: 'Order@12345',
        roleId: roleMap['Order Management User']._id.toString(),
      })
  );
  const createdUserId = createUserRes.body.data._id;

  await checkEndpoint('Admin', 'PATCH', '/api/v1/admin/users/:id', 200, () =>
    request(app)
      .patch(`/api/v1/admin/users/${createdUserId}`)
      .set(authHeader)
      .send({ mobile: '9876500001' })
  );

  await checkEndpoint('Admin', 'GET', '/api/v1/admin/roles', 200, () =>
    request(app).get('/api/v1/admin/roles').set(authHeader)
  );

  const createRoleRes = await checkEndpoint('Admin', 'POST', '/api/v1/admin/roles', 201, () =>
    request(app)
      .post('/api/v1/admin/roles')
      .set(authHeader)
      .send({
        name: 'Custom Sales Viewer',
        description: 'View-only leads',
        permissions: { leads: ['View'] },
      })
  );
  const customRoleId = createRoleRes.body.data._id;

  await checkEndpoint('Admin', 'PATCH', '/api/v1/admin/roles/:id', 200, () =>
    request(app)
      .patch(`/api/v1/admin/roles/${customRoleId}`)
      .set(authHeader)
      .send({ description: 'Updated view-only leads' })
  );

  await checkEndpoint('Admin', 'GET', '/api/v1/admin/config', 200, () =>
    request(app).get('/api/v1/admin/config').set(authHeader)
  );

  await checkEndpoint('Admin', 'PATCH', '/api/v1/admin/config', 200, () =>
    request(app)
      .patch('/api/v1/admin/config')
      .set(authHeader)
      .send({ stalledLeadThresholdHours: 48 })
  );

  await checkEndpoint('Admin', 'GET', '/api/v1/admin/audit-logs', 200, () =>
    request(app).get('/api/v1/admin/audit-logs').set(authHeader)
  );

  // 4. Leads & Follow-Ups
  const leadRes = await checkEndpoint('Leads', 'POST', '/api/v1/leads', 201, () =>
    request(app).post('/api/v1/leads').set(authHeader).send({
      leadName: 'CNC Flange Enquiry',
      companyName: 'Mehta Engineering',
      contactPerson: 'Suresh Mehta',
      mobileNumber: '9898989898',
      email: 'suresh@mehta.example.com',
      category: 'Hot Lead',
      requirementDetails: '200 SS Flanges',
    })
  );
  const leadId = leadRes.body.data._id;

  await checkEndpoint('Leads', 'GET', '/api/v1/leads', 200, () =>
    request(app).get('/api/v1/leads').set(authHeader)
  );

  await checkEndpoint('Leads', 'GET', '/api/v1/leads/:id', 200, () =>
    request(app).get(`/api/v1/leads/${leadId}`).set(authHeader)
  );

  await checkEndpoint('Leads', 'PATCH', '/api/v1/leads/:id', 200, () =>
    request(app)
      .patch(`/api/v1/leads/${leadId}`)
      .set(authHeader)
      .send({ internalRemarks: 'Priority client' })
  );

  await checkEndpoint('Leads', 'PATCH', '/api/v1/leads/:id/stage', 200, () =>
    request(app)
      .patch(`/api/v1/leads/${leadId}/stage`)
      .set(authHeader)
      .send({ stage: 'Quotation Sent', remarks: 'Sent quote #Q-101' })
  );

  await checkEndpoint('Leads', 'GET', '/api/v1/leads/pipeline', 200, () =>
    request(app).get('/api/v1/leads/pipeline').set(authHeader)
  );

  await checkEndpoint('Leads', 'PATCH', '/api/v1/leads/bulk/category', 200, () =>
    request(app)
      .patch('/api/v1/leads/bulk/category')
      .set(authHeader)
      .send({ leadIds: [leadId], category: 'Warm Lead' })
  );

  const leadExcel = await buildExcelBuffer({
    sheetName: 'Leads',
    columns: [
      { header: 'lead_name', key: 'lead_name', width: 20 },
      { header: 'mobile_number', key: 'mobile_number', width: 15 },
    ],
    rows: [{ lead_name: 'Imported Lead', mobile_number: '9000011111' }],
  });

  await checkEndpoint('Leads', 'POST', '/api/v1/leads/bulk/import', 201, () =>
    request(app)
      .post('/api/v1/leads/bulk/import')
      .set(authHeader)
      .attach('file', Buffer.from(leadExcel), 'leads.xlsx')
  );

  await checkEndpoint('Leads', 'GET', '/api/v1/leads/export/excel', 200, () =>
    request(app).get('/api/v1/leads/export/excel').set(authHeader)
  );

  const followUpRes = await checkEndpoint('FollowUps', 'POST', '/api/v1/follow-ups', 201, () =>
    request(app)
      .post('/api/v1/follow-ups')
      .set(authHeader)
      .send({
        leadId,
        scheduledDate: new Date(Date.now() - 3600000).toISOString(),
        nextRequirement: 'Follow up on quote',
      })
  );
  const followUpId = followUpRes.body.data._id;

  await checkEndpoint('FollowUps', 'GET', '/api/v1/follow-ups', 200, () =>
    request(app).get('/api/v1/follow-ups?bucket=overdue').set(authHeader)
  );

  await checkEndpoint('FollowUps', 'PATCH', '/api/v1/follow-ups/:id', 200, () =>
    request(app)
      .patch(`/api/v1/follow-ups/${followUpId}`)
      .set(authHeader)
      .send({ status: 'Completed', completionRemarks: 'Spoke with client' })
  );

  // 5. Vendors & Orders
  const vendorRes = await checkEndpoint('Vendors', 'POST', '/api/v1/vendors', 201, () =>
    request(app).post('/api/v1/vendors').set(authHeader).send({
      vendorName: 'Gujarat Plating Works',
      mobileNumber: '9111122222',
      email: 'plating@guj.example.com',
      activityCategory: 'Electroplating',
    })
  );
  const vendorId = vendorRes.body.data._id;

  await checkEndpoint('Vendors', 'GET', '/api/v1/vendors', 200, () =>
    request(app).get('/api/v1/vendors').set(authHeader)
  );

  await checkEndpoint('Vendors', 'GET', '/api/v1/vendors/:id', 200, () =>
    request(app).get(`/api/v1/vendors/${vendorId}`).set(authHeader)
  );

  await checkEndpoint('Vendors', 'PATCH', '/api/v1/vendors/:id', 200, () =>
    request(app)
      .patch(`/api/v1/vendors/${vendorId}`)
      .set(authHeader)
      .send({ remarks: 'Preferred vendor' })
  );

  const orderRes = await checkEndpoint('Orders', 'POST', '/api/v1/orders', 201, () =>
    request(app)
      .post('/api/v1/orders')
      .set(authHeader)
      .send({
        customerName: 'Mehta Engineering',
        contactInformation: { mobileNumber: '9898989898', email: 'suresh@mehta.example.com' },
        productOrServiceDetails: '200 SS Flanges',
        quantity: 200,
        pricingInformation: { unitPrice: 250 },
        assignedVendor: vendorId,
        expectedDeliveryDate: new Date(Date.now() - 86400000).toISOString(),
        currentStatus: 'Vendor Pending',
      })
  );
  const orderId = orderRes.body.data._id;

  await checkEndpoint('Orders', 'GET', '/api/v1/orders', 200, () =>
    request(app).get('/api/v1/orders').set(authHeader)
  );

  await checkEndpoint('Orders', 'GET', '/api/v1/orders/:id', 200, () =>
    request(app).get(`/api/v1/orders/${orderId}`).set(authHeader)
  );

  await checkEndpoint('Orders', 'PATCH', '/api/v1/orders/:id', 200, () =>
    request(app)
      .patch(`/api/v1/orders/${orderId}`)
      .set(authHeader)
      .send({ internalRemarks: 'Batch #1' })
  );

  await checkEndpoint('Orders', 'PATCH', '/api/v1/orders/:id/status', 200, () =>
    request(app)
      .patch(`/api/v1/orders/${orderId}/status`)
      .set(authHeader)
      .send({ status: 'Processing' })
  );

  await checkEndpoint('Orders', 'GET', '/api/v1/orders/monitoring', 200, () =>
    request(app).get('/api/v1/orders/monitoring').set(authHeader)
  );

  const orderExcel = await buildExcelBuffer({
    sheetName: 'Orders',
    columns: [
      { header: 'customer_name', key: 'customer_name', width: 20 },
      { header: 'mobile_number', key: 'mobile_number', width: 15 },
      { header: 'product_or_service_details', key: 'product', width: 24 },
      { header: 'quantity', key: 'quantity', width: 10 },
    ],
    rows: [
      {
        customer_name: 'Bulk Order Client',
        mobile_number: '9777766666',
        product: 'Brass Valve',
        quantity: 50,
      },
    ],
  });

  await checkEndpoint('Orders', 'POST', '/api/v1/orders/bulk/import', 201, () =>
    request(app)
      .post('/api/v1/orders/bulk/import')
      .set(authHeader)
      .attach('file', Buffer.from(orderExcel), 'orders.xlsx')
  );

  await checkEndpoint('Orders', 'GET', '/api/v1/orders/export/excel', 200, () =>
    request(app).get('/api/v1/orders/export/excel').set(authHeader)
  );

  // 6. Ledger
  const ledgerAccRes = await checkEndpoint('Ledger', 'POST', '/api/v1/ledger/accounts', 201, () =>
    request(app).post('/api/v1/ledger/accounts').set(authHeader).send({
      accountType: 'Customer',
      accountName: 'Mehta Engineering',
      mobileNumber: '9898989898',
      email: 'suresh@mehta.example.com',
      openingBalance: 5000,
    })
  );
  const accountId = ledgerAccRes.body.data._id;

  await checkEndpoint('Ledger', 'GET', '/api/v1/ledger/accounts', 200, () =>
    request(app).get('/api/v1/ledger/accounts').set(authHeader)
  );

  await checkEndpoint('Ledger', 'GET', '/api/v1/ledger/accounts/:id', 200, () =>
    request(app).get(`/api/v1/ledger/accounts/${accountId}`).set(authHeader)
  );

  await checkEndpoint('Ledger', 'PATCH', '/api/v1/ledger/accounts/:id', 200, () =>
    request(app)
      .patch(`/api/v1/ledger/accounts/${accountId}`)
      .set(authHeader)
      .send({ remarks: 'Verified GST party' })
  );

  await checkEndpoint('Ledger', 'POST', '/api/v1/ledger/transactions', 201, () =>
    request(app).post('/api/v1/ledger/transactions').set(authHeader).send({
      ledgerAccountId: accountId,
      description: 'Order Invoice',
      debitAmount: 50000,
      linkedOrder: orderId,
    })
  );

  await checkEndpoint('Ledger', 'GET', '/api/v1/ledger/transactions', 200, () =>
    request(app).get('/api/v1/ledger/transactions').set(authHeader)
  );

  await checkEndpoint('Ledger', 'GET', '/api/v1/ledger/summary', 200, () =>
    request(app).get('/api/v1/ledger/summary').set(authHeader)
  );

  await checkEndpoint('Ledger', 'GET', '/api/v1/ledger/accounts/:id/export/excel', 200, () =>
    request(app).get(`/api/v1/ledger/accounts/${accountId}/export/excel`).set(authHeader)
  );

  await checkEndpoint('Ledger', 'GET', '/api/v1/ledger/accounts/:id/export/pdf', 200, () =>
    request(app).get(`/api/v1/ledger/accounts/${accountId}/export/pdf`).set(authHeader)
  );

  // 7. Dashboard & Reports
  await checkEndpoint('Dashboard', 'GET', '/api/v1/dashboard', 200, () =>
    request(app).get('/api/v1/dashboard').set(authHeader)
  );

  await checkEndpoint('Dashboard', 'GET', '/api/v1/dashboard/recent-activity', 200, () =>
    request(app).get('/api/v1/dashboard/recent-activity').set(authHeader)
  );

  await checkEndpoint('Reports', 'GET', '/api/v1/reports/leads?format=json', 200, () =>
    request(app).get('/api/v1/reports/leads?format=json').set(authHeader)
  );

  await checkEndpoint('Reports', 'GET', '/api/v1/reports/orders?format=excel', 200, () =>
    request(app).get('/api/v1/reports/orders?format=excel').set(authHeader)
  );

  await checkEndpoint('Reports', 'GET', '/api/v1/reports/ledger?format=pdf', 200, () =>
    request(app).get('/api/v1/reports/ledger?format=pdf').set(authHeader)
  );

  // 8. Communications
  await checkEndpoint('Communications', 'POST', '/api/v1/communications/send (WhatsApp)', 201, () =>
    request(app).post('/api/v1/communications/send').set(authHeader).send({
      channel: 'WhatsApp',
      entityType: 'Lead',
      entityId: leadId,
      messageBody: 'Hello from Arihant Engineering Works',
    })
  );

  await checkEndpoint('Communications', 'POST', '/api/v1/communications/send (Email)', 201, () =>
    request(app).post('/api/v1/communications/send').set(authHeader).send({
      channel: 'Email',
      entityType: 'Order',
      entityId: orderId,
      subject: 'Order Confirmation',
      messageBody: 'Your order is in progress.',
    })
  );

  await checkEndpoint('Communications', 'POST', '/api/v1/communications/send-bulk', 200, () =>
    request(app)
      .post('/api/v1/communications/send-bulk')
      .set(authHeader)
      .send({
        channel: 'WhatsApp',
        entityType: 'Lead',
        entityIds: [leadId],
        messageBody: 'Bulk update message',
      })
  );

  await checkEndpoint(
    'Communications',
    'POST',
    '/api/v1/communications/webhooks/email-inbound',
    201,
    () =>
      request(app).post('/api/v1/communications/webhooks/email-inbound').send({
        fromEmail: 'suresh@mehta.example.com',
        subject: 'Re: Quote',
        messageBody: 'Please proceed.',
      })
  );

  await checkEndpoint('Communications', 'GET', '/api/v1/communications/history', 200, () =>
    request(app).get('/api/v1/communications/history').set(authHeader)
  );

  // 9. Cron Jobs & Notifications
  await runFollowUpReminderCheck();
  await runStalledLeadCheck();
  await runOrderDelayCheck();
  await runLedgerReminderCheck();

  const notifRes = await checkEndpoint('Notifications', 'GET', '/api/v1/notifications', 200, () =>
    request(app).get('/api/v1/notifications').set(authHeader)
  );

  if (notifRes.body.data.notifications.length > 0) {
    const firstNotifId = notifRes.body.data.notifications[0]._id;
    await checkEndpoint('Notifications', 'PATCH', '/api/v1/notifications/:id/read', 200, () =>
      request(app).patch(`/api/v1/notifications/${firstNotifId}/read`).set(authHeader)
    );
  }

  await checkEndpoint('Notifications', 'PATCH', '/api/v1/notifications/read-all', 200, () =>
    request(app).patch('/api/v1/notifications/read-all').set(authHeader)
  );

  // 10. Soft Deletes & Logout
  await checkEndpoint('Leads', 'DELETE', '/api/v1/leads/:id', 200, () =>
    request(app).delete(`/api/v1/leads/${leadId}`).set(authHeader)
  );

  await checkEndpoint('Orders', 'DELETE', '/api/v1/orders/:id', 200, () =>
    request(app).delete(`/api/v1/orders/${orderId}`).set(authHeader)
  );

  await checkEndpoint('Auth', 'POST', '/api/v1/auth/logout', 200, () =>
    request(app).post('/api/v1/auth/logout').send({ refreshToken: newRefreshToken })
  );

  // Generate Markdown Report
  const total = results.length;
  const passedCount = results.filter((r) => r.passed).length;
  const failedCount = total - passedCount;
  const avgMs = Math.round(results.reduce((s, r) => s + r.durationMs, 0) / total);

  const lines = [
    '# ArihantCRM Backend — End-to-End API Test Report',
    '',
    `- **Generated At**: ${new Date().toISOString()}`,
    `- **Database Target**: MongoDB Atlas (\`arihantcrm_test\`)`,
    `- **Total Endpoints Tested**: ${total}`,
    `- **Passed**: ${passedCount}`,
    `- **Failed**: ${failedCount}`,
    `- **Average Response Time**: ${avgMs} ms`,
    '',
    '| # | Module | Method | Endpoint | Expected | Actual | Latency (ms) | Status |',
    '|---|---|---|---|---|---|---|---|',
    ...results.map(
      (r, idx) =>
        `| ${idx + 1} | ${r.module} | \`${r.method}\` | \`${r.endpoint}\` | ${r.expectedStatus} | ${r.actualStatus} | ${r.durationMs} | ${r.passed ? 'PASS' : 'FAIL'} |`
    ),
    '',
  ];

  const reportPath = path.resolve(__dirname, '../../docs/api-test-report.md');
  fs.writeFileSync(reportPath, lines.join('\n'), 'utf8');
  console.log(`API Report generated: ${reportPath} (${passedCount}/${total} PASSED)`);

  await closeTestDB();
}

main().catch(async (err) => {
  console.error('API Report generation failed:', err);
  await closeTestDB();
  process.exit(1);
});
