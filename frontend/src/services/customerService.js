import apiClient from './apiClient';

export async function listCustomers(params = {}) {
  const { data } = await apiClient.get('/customers', { params });
  return data;
}

export async function getCustomerById(customerId) {
  const { data } = await apiClient.get(`/customers/${customerId}`);
  return data.data;
}

export async function createCustomer(payload) {
  const { data } = await apiClient.post('/customers', payload);
  return data.data;
}

export async function updateCustomer(customerId, payload) {
  const { data } = await apiClient.patch(`/customers/${customerId}`, payload);
  return data.data;
}
