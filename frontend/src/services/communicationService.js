import apiClient from './apiClient';

export async function listCommunicationHistory(params = {}) {
  const { data } = await apiClient.get('/communications/history', { params });
  return data;
}

export async function sendCommunication(payload) {
  const { data } = await apiClient.post('/communications/send', payload);
  return data.data;
}

export async function sendBulkCommunication(payload) {
  const { data } = await apiClient.post('/communications/send-bulk', payload);
  return data.data;
}
