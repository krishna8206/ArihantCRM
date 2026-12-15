import apiClient from './apiClient';

export async function getLedgerSummary() {
  const { data } = await apiClient.get('/ledger/summary');
  return data.data;
}

export async function listLedgerAccounts(params = {}) {
  const { data } = await apiClient.get('/ledger/accounts', { params });
  return data;
}

export async function getLedgerAccountById(accountId, params = {}) {
  const { data } = await apiClient.get(`/ledger/accounts/${accountId}`, { params });
  return data.data;
}

export async function createLedgerAccount(payload) {
  const { data } = await apiClient.post('/ledger/accounts', payload);
  return data.data;
}

export async function updateLedgerAccount(accountId, payload) {
  const { data } = await apiClient.patch(`/ledger/accounts/${accountId}`, payload);
  return data.data;
}

export async function listTransactions(params = {}) {
  const { data } = await apiClient.get('/ledger/transactions', { params });
  return data;
}

export async function recordTransaction(payload) {
  const { data } = await apiClient.post('/ledger/transactions', payload);
  return data.data;
}

export async function exportStatementExcel(accountId, params = {}) {
  const response = await apiClient.get(`/ledger/accounts/${accountId}/export/excel`, {
    params,
    responseType: 'blob',
  });
  return response.data;
}

export async function exportStatementPdf(accountId, params = {}) {
  const response = await apiClient.get(`/ledger/accounts/${accountId}/export/pdf`, {
    params,
    responseType: 'blob',
  });
  return response.data;
}
