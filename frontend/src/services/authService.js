import apiClient from './apiClient';

export async function loginRequest(credentials) {
  const { data } = await apiClient.post('/auth/login', credentials);
  return data.data;
}

export async function logoutRequest(refreshToken) {
  await apiClient.post('/auth/logout', { refreshToken });
}

export async function getMeRequest() {
  const { data } = await apiClient.get('/auth/me');
  return data.data;
}

export async function getAppConfigRequest() {
  const { data } = await apiClient.get('/auth/config');
  return data.data;
}

export async function changePasswordRequest(payload) {
  const { data } = await apiClient.patch('/auth/change-password', payload);
  return data;
}
