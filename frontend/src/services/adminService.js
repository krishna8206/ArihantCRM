import apiClient from './apiClient';

export async function listUsers(params = {}) {
  const { data } = await apiClient.get('/admin/users', { params });
  return data;
}

export async function createUser(payload) {
  const { data } = await apiClient.post('/admin/users', payload);
  return data.data;
}

export async function updateUser(userId, payload) {
  const { data } = await apiClient.patch(`/admin/users/${userId}`, payload);
  return data.data;
}

export async function listRoles() {
  const { data } = await apiClient.get('/admin/roles');
  return data.data;
}

export async function createRole(payload) {
  const { data } = await apiClient.post('/admin/roles', payload);
  return data.data;
}

export async function updateRole(roleId, payload) {
  const { data } = await apiClient.patch(`/admin/roles/${roleId}`, payload);
  return data.data;
}

export async function getSystemConfig() {
  const { data } = await apiClient.get('/admin/config');
  return data.data;
}

export async function updateSystemConfig(payload) {
  const { data } = await apiClient.patch('/admin/config', payload);
  return data.data;
}

export async function sendTestEmail(to) {
  const { data } = await apiClient.post('/admin/config/test-email', { to });
  return data;
}

export async function syncIndiaMartLeads() {
  const { data } = await apiClient.post('/admin/config/indiamart-sync');
  return data.data;
}

export async function sendDailyReportNow() {
  const { data } = await apiClient.post('/admin/daily-report/send-now');
  return data.data;
}

export async function listAuditLogs(params = {}) {
  const { data } = await apiClient.get('/admin/audit-logs', { params });
  return data;
}
