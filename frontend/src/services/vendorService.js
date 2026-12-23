import apiClient from './apiClient';

export async function listVendors(params = {}) {
  const { data } = await apiClient.get('/vendors', { params });
  return data;
}

export async function getVendorById(vendorId) {
  const { data } = await apiClient.get(`/vendors/${vendorId}`);
  return data.data;
}

export async function createVendor(payload) {
  const { data } = await apiClient.post('/vendors', payload);
  return data.data;
}

export async function updateVendor(vendorId, payload) {
  const { data } = await apiClient.patch(`/vendors/${vendorId}`, payload);
  return data.data;
}

export async function getVendorPurchaseBoard(params = {}) {
  const { data } = await apiClient.get('/vendors/purchase-board', { params });
  return data.data || [];
}
