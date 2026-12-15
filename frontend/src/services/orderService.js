import apiClient from './apiClient';

export async function listOrders(params = {}) {
  const { data } = await apiClient.get('/orders', { params });
  return data;
}

export async function getOrderById(orderId) {
  const { data } = await apiClient.get(`/orders/${orderId}`);
  return data.data;
}

export async function createOrder(payload) {
  const { data } = await apiClient.post('/orders', payload);
  return data.data;
}

export async function updateOrder(orderId, payload) {
  const { data } = await apiClient.patch(`/orders/${orderId}`, payload);
  return data.data;
}

export async function updateOrderStatus(orderId, payload) {
  const { data } = await apiClient.patch(`/orders/${orderId}/status`, payload);
  return data.data;
}

export async function deleteOrder(orderId) {
  const { data } = await apiClient.delete(`/orders/${orderId}`);
  return data;
}

export async function getOrderMonitoringSummary() {
  const { data } = await apiClient.get('/orders/monitoring');
  return data.data;
}

export async function bulkImportOrders(file) {
  const formData = new FormData();
  formData.append('file', file);
  const { data } = await apiClient.post('/orders/bulk/import', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data.data;
}

export async function exportOrdersExcel(params = {}) {
  const response = await apiClient.get('/orders/export/excel', {
    params,
    responseType: 'blob',
  });
  return response.data;
}
