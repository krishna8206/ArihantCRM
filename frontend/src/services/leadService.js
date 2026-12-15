import apiClient from './apiClient';

export async function listLeads(params = {}) {
  const { data } = await apiClient.get('/leads', { params });
  return data;
}

export async function getLeadById(leadId) {
  const { data } = await apiClient.get(`/leads/${leadId}`);
  return data.data;
}

export async function createLead(payload) {
  const { data } = await apiClient.post('/leads', payload);
  return data.data;
}

export async function updateLead(leadId, payload) {
  const { data } = await apiClient.patch(`/leads/${leadId}`, payload);
  return data.data;
}

export async function transitionLeadStage(leadId, payload) {
  const { data } = await apiClient.patch(`/leads/${leadId}/stage`, payload);
  return data.data;
}

export async function deleteLead(leadId) {
  const { data } = await apiClient.delete(`/leads/${leadId}`);
  return data;
}

export async function getPipelineSummary() {
  const { data } = await apiClient.get('/leads/pipeline');
  return data.data;
}

export async function bulkAssignCategory(payload) {
  const { data } = await apiClient.patch('/leads/bulk/category', payload);
  return data.data;
}

export async function bulkImportLeads(file) {
  const formData = new FormData();
  formData.append('file', file);
  const { data } = await apiClient.post('/leads/bulk/import', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data.data;
}

export async function exportLeadsExcel(params = {}) {
  const response = await apiClient.get('/leads/export/excel', {
    params,
    responseType: 'blob',
  });
  return response.data;
}
