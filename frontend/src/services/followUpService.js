import apiClient from './apiClient';

export async function listFollowUps(params = {}) {
  const { data } = await apiClient.get('/follow-ups', { params });
  return data;
}

export async function createFollowUp(payload) {
  const { data } = await apiClient.post('/follow-ups', payload);
  return data.data;
}

export async function updateFollowUp(followUpId, payload) {
  const { data } = await apiClient.patch(`/follow-ups/${followUpId}`, payload);
  return data.data;
}
